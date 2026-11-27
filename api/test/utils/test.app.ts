import {JwtService} from "@nestjs/jwt";
import {NestExpressApplication} from "@nestjs/platform-express";
import {Test} from "@nestjs/testing";
import {getStorageToken, ThrottlerStorage, ThrottlerStorageService} from "@nestjs/throttler";
import request, {Response} from "supertest";
import {DataSource} from "typeorm";
import {API_PREFIX} from "../../src/app.constants.js";
import {AppModule} from "../../src/app.module.js";
import {configureApp} from "../../src/app.setup.js";
import {REFRESH_COOKIE_NAME} from "../../src/auth/auth.constants.js";
import {ProjectEntity} from "../../src/entities/project.entity.js";
import {ProjectMemberEntity, ProjectRole} from "../../src/entities/project.member.entity.js";
import {UserEntity} from "../../src/entities/user.entity.js";
import {CreateProjectDto} from "../../src/projects/dto/create.project.dto.js";
import {ProjectService} from "../../src/projects/project.service.js";
import {NewUser, UserService} from "../../src/users/user.service.js";

export const DEFAULT_PASSWORD = 'Passw0rd!';

export const api = (path: string) => `/${API_PREFIX}${path}`;
export const bearer = (token: string) => `Bearer ${token}`;
export const refreshCookieHeader = (token: string) => `${REFRESH_COOKIE_NAME}=${token}`;

export interface ParsedCookie {
    value: string;
    attributes: string;
    /** Сколько дней до истечения (по атрибуту Expires) */
    daysLeft: number;
}

export function getRefreshCookie(res: Response): ParsedCookie | undefined {
    const raw = ([] as string[]).concat(res.headers['set-cookie'] ?? []).find((c) => c.startsWith(`${REFRESH_COOKIE_NAME}=`));
    if (!raw) return undefined;

    const [pair, ...attributes] = raw.split('; ');
    const expires = attributes.find((a) => a.startsWith('Expires='))?.slice('Expires='.length);
    return {
        value: pair.slice(REFRESH_COOKIE_NAME.length + 1),
        attributes: attributes.join('; '),
        daysLeft: expires ? (new Date(expires).getTime() - Date.now()) / 86_400_000 : NaN,
    };
}

/** Хранилище лимитера, которое можно обнулить между тестами: иначе 5 входов в минуту на всех */
class ResettableThrottlerStorage implements ThrottlerStorage {
    private storage = new ThrottlerStorageService();

    increment(...args: Parameters<ThrottlerStorage['increment']>) {
        return this.storage.increment(...args);
    }

    reset(): void {
        this.storage.onApplicationShutdown();
        this.storage = new ThrottlerStorageService();
    }
}

let userSeq = 0;
let projectSeq = 0;

/** Приложение целиком (AppModule + configureApp) на тестовой базе */
export class TestApp {
    private constructor(
        readonly app: NestExpressApplication,
        private readonly throttlerStorage: ResettableThrottlerStorage,
    ) {}

    static async create(): Promise<TestApp> {
        const throttlerStorage = new ResettableThrottlerStorage();
        const moduleRef = await Test.createTestingModule({imports: [AppModule]})
            .overrideProvider(getStorageToken()).useValue(throttlerStorage)
            .compile();

        const app = configureApp(moduleRef.createNestApplication<NestExpressApplication>({logger: false}));
        await app.init();
        return new TestApp(app, throttlerStorage);
    }

    http() {
        return request(this.app.getHttpServer());
    }

    /** Пустая база и обнулённый лимитер — каждый тест начинает с чистого листа */
    async reset(): Promise<void> {
        // CASCADE заодно чистит всё, что ссылается на проекты и пользователей: сценарии, папки, комментарии…
        await this.db.query('TRUNCATE project_members, projects, refresh_sessions, users RESTART IDENTITY CASCADE');
        this.throttlerStorage.reset();
    }

    /** Запросы к API от имени пользователя */
    as(user: UserEntity) {
        const authorization = bearer(this.app.get(JwtService).sign({sub: String(user.id), role: user.role}));
        return {
            get: (path: string) => this.http().get(api(path)).set('Authorization', authorization),
            post: (path: string, body?: object) => this.http().post(api(path)).set('Authorization', authorization).send(body),
            patch: (path: string, body: object) => this.http().patch(api(path)).set('Authorization', authorization).send(body),
            put: (path: string, body: object) => this.http().put(api(path)).set('Authorization', authorization).send(body),
            delete: (path: string) => this.http().delete(api(path)).set('Authorization', authorization),
            upload: (path: string, content: Buffer, fileName: string, fields: Record<string, string> = {}) =>
                Object.entries(fields).reduce(
                    (req, [name, value]) => req.field(name, value),
                    this.http().post(api(path)).set('Authorization', authorization).attach('file', content, fileName),
                ),
        };
    }

    createUser(data: Partial<NewUser> = {}): Promise<UserEntity> {
        return this.app.get(UserService).create({
            email: `user${++userSeq}@e2e.test`,
            password: DEFAULT_PASSWORD,
            name: 'Иван',
            surname: 'Петров',
            ...data,
        });
    }

    createProject(lead: UserEntity, data: Partial<CreateProjectDto> = {}): Promise<ProjectEntity> {
        return this.app.get(ProjectService).create({
            key: `P${++projectSeq}`,
            name: `Проект ${projectSeq}`,
            color: 'indigo',
            leadId: lead.id,
            ...data,
        });
    }

    async addMember(project: ProjectEntity, user: UserEntity, role: ProjectRole): Promise<void> {
        await this.db.getRepository(ProjectMemberEntity).save({projectId: project.id, userId: user.id, role});
    }

    /** Access-токен в обход /auth/login: не расходует лимит попыток входа */
    accessToken(user: UserEntity): Promise<string> {
        return this.app.get(JwtService).signAsync({sub: String(user.id), role: user.role});
    }

    get db(): DataSource {
        return this.app.get(DataSource);
    }

    close(): Promise<void> {
        return this.app.close();
    }
}
