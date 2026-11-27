import {existsSync} from "node:fs";
import {basename, join} from "node:path";
import {ProjectRole} from "../src/entities/project.member.entity.js";
import {UserEntity, UserRole} from "../src/entities/user.entity.js";
import {api, bearer, getRefreshCookie, refreshCookieHeader, TestApp} from "./utils/test.app.js";

// Минимальные настоящие картинки: тип определяется по сигнатуре в начале файла
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
const JPEG = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10]), Buffer.from('JFIF\0'), Buffer.alloc(64), Buffer.from([0xFF, 0xD9])]);

const avatarPath = (avatarUrl: string) => join(process.env.UPLOAD_DIR!, 'avatars', basename(avatarUrl));

describe('Пользователи', () => {
    let t: TestApp;
    let admin: UserEntity;
    let adminToken: string;

    beforeAll(async () => {
        t = await TestApp.create();
    });
    afterAll(() => t.close());
    beforeEach(async () => {
        await t.reset();
        admin = await t.createUser({role: UserRole.Admin});
        adminToken = await t.accessToken(admin);
    });

    const validUser = {email: 'New.User@E2E.test', password: 'Qwerty12!', name: 'Валерий', surname: 'Кузнецов'};

    describe('POST /users', () => {
        const create = (body: object, token = adminToken) =>
            t.http().post(api('/users')).set('Authorization', bearer(token)).send(body);

        it('админ создаёт пользователя: почта в нижнем регистре, пароль в ответ не попадает', async () => {
            const res = await create({...validUser, username: 'v_kuznetsov', position: 'Ведущий инженер', team: 'Биллинг'}).expect(201);

            expect(res.body).toMatchObject({
                email: 'new.user@e2e.test', name: 'Валерий', surname: 'Кузнецов', username: 'v_kuznetsov',
                position: 'Ведущий инженер', department: null, team: 'Биллинг', role: UserRole.User, avatarUrl: null,
            });
            expect(res.body).not.toHaveProperty('password');
        });

        it('создавать может только админ', async () => {
            const user = await t.createUser();

            await t.http().post(api('/users')).send(validUser).expect(401);
            await create(validUser, await t.accessToken(user)).expect(403);
        });

        it('имя и фамилия обязательны', async () => {
            const res = await create({email: validUser.email, password: validUser.password}).expect(400);

            expect(res.body.message).toEqual(expect.arrayContaining(['Укажите имя', 'Укажите фамилию']));
        });

        it('слабый пароль — перечисляет все нарушенные правила', async () => {
            const res = await create({...validUser, password: 'weak'}).expect(400);

            expect(res.body.message).toEqual(expect.arrayContaining([
                'Пароль: от 8 до 16 символов',
                'Пароль: минимум 1 заглавная буква',
                'Пароль: минимум 1 специальный символ (!@#$%^&*)',
            ]));
        });

        it('ник — без @, от 5 до 32 символов', async () => {
            await create({...validUser, username: '@ivan'}).expect(400);
            await create({...validUser, username: 'ivan'}).expect(400);
        });

        it('занятые почта или ник — 409', async () => {
            await t.createUser({email: 'taken@e2e.test', username: 'taken_nick'});

            const email = await create({...validUser, email: 'TAKEN@e2e.test'}).expect(409);
            const nick = await create({...validUser, username: 'taken_nick'}).expect(409);

            expect(email.body.message).toBe('Пользователь с такой почтой уже существует');
            expect(nick.body.message).toBe('Этот ник уже занят');
        });
    });

    describe('PATCH /users/:id', () => {
        const update = (id: number, body: object, token = adminToken) =>
            t.http().patch(api(`/users/${id}`)).set('Authorization', bearer(token)).send(body);

        it('меняет только переданные поля', async () => {
            const user = await t.createUser({position: 'Тестировщик', team: 'Биллинг'});

            const res = await update(user.id, {position: 'Ведущий тестировщик'}).expect(200);

            expect(res.body).toMatchObject({name: 'Иван', surname: 'Петров', position: 'Ведущий тестировщик', team: 'Биллинг'});
        });

        it('занятый ник — 409, несуществующий пользователь — 404', async () => {
            await t.createUser({username: 'taken_nick'});
            const user = await t.createUser();

            await update(user.id, {username: 'taken_nick'}).expect(409);
            await update(999_999, {name: 'Кто-то'}).expect(404);
        });

        it('менять может только админ', async () => {
            const user = await t.createUser();

            await update(user.id, {name: 'Хакер'}, await t.accessToken(user)).expect(403);
        });
    });

    describe('администрирование', () => {
        const asAdmin = {
            get: (path: string) => t.http().get(api(path)).set('Authorization', bearer(adminToken)),
            patch: (path: string, body: object) => t.http().patch(api(path)).set('Authorization', bearer(adminToken)).send(body),
            post: (path: string) => t.http().post(api(path)).set('Authorization', bearer(adminToken)),
        };
        const login = (email: string, password = 'Passw0rd!') =>
            t.http().post(api('/auth/login')).send({email, password});

        it('GET /users — список всех пользователей, только для админа', async () => {
            const user = await t.createUser({surname: 'Абрамов'});

            const res = await asAdmin.get('/users').expect(200);
            await t.http().get(api('/users')).set('Authorization', bearer(await t.accessToken(user))).expect(403);

            expect(res.body.map((u: {id: number}) => u.id)).toEqual([user.id, admin.id]);
            expect(res.body[0]).not.toHaveProperty('password');
        });

        it('админ меняет почту, системную роль и пароль', async () => {
            const user = await t.createUser();

            const res = await asAdmin.patch(`/users/${user.id}`, {email: 'Renamed@E2E.test', role: UserRole.Admin, password: 'NewPass1!'}).expect(200);

            expect(res.body).toMatchObject({email: 'renamed@e2e.test', role: UserRole.Admin});
            await login('renamed@e2e.test', 'NewPass1!').expect(200);
        });

        it('занятую почту при изменении не даёт', async () => {
            const user = await t.createUser();

            await asAdmin.patch(`/users/${user.id}`, {email: admin.email}).expect(409);
        });

        it('нельзя снять роль администратора с себя и заблокировать себя', async () => {
            const demote = await asAdmin.patch(`/users/${admin.id}`, {role: UserRole.User}).expect(400);
            const block = await asAdmin.post(`/users/${admin.id}/block`).expect(400);

            expect(demote.body.message).toBe('Нельзя снять роль администратора с самого себя');
            expect(block.body.message).toBe('Нельзя заблокировать самого себя');
        });

        it('блокировка сразу завершает сессии и не даёт войти; разблокировка возвращает доступ', async () => {
            const user = await t.createUser();
            const project = await t.createProject(admin);
            await t.addMember(project, user, ProjectRole.Qa);
            const session = await login(user.email).expect(200);
            const refreshToken = getRefreshCookie(session)!.value;

            const blocked = await asAdmin.post(`/users/${user.id}/block`).expect(200);
            expect(blocked.body.active).toBe(false);
            await t.http().post(api('/auth/refresh')).set('Cookie', refreshCookieHeader(refreshToken)).expect(401);
            await login(user.email).expect(403);

            const unblocked = await asAdmin.post(`/users/${user.id}/unblock`).expect(200);
            expect(unblocked.body.active).toBe(true);
            const relogin = await login(user.email).expect(200);
            // Участие в проектах пережило блокировку
            await t.http().get(api(`/projects/${project.key}`)).set('Authorization', bearer(relogin.body.accessToken)).expect(200);
        });
    });

    describe('PUT /users/me/avatar', () => {
        let user: UserEntity;
        let token: string;

        beforeEach(async () => {
            user = await t.createUser();
            token = await t.accessToken(user);
        });

        const upload = (file: Buffer, filename: string, contentType: string) =>
            t.http().put(api('/users/me/avatar')).set('Authorization', bearer(token))
                .attach('avatar', file, {filename, contentType});

        it('принимает PNG, JPEG и GIF; при замене удаляет старый файл', async () => {
            let previous: string | null = null;

            for (const [file, ext, type] of [[PNG, 'png', 'image/png'], [JPEG, 'jpg', 'image/jpeg'], [GIF, 'gif', 'image/gif']] as const) {
                const res = await upload(file, `avatar.${ext}`, type).expect(200);

                expect(res.body.avatarUrl).toMatch(new RegExp(`^/upload/avatars/[0-9a-f-]{36}\\.${ext}$`));
                expect(existsSync(avatarPath(res.body.avatarUrl))).toBe(true);
                if (previous) expect(existsSync(avatarPath(previous))).toBe(false);
                previous = res.body.avatarUrl;
            }
        });

        it('расширение берётся из содержимого, а не из имени файла', async () => {
            const res = await upload(PNG, 'photo.gif', 'image/gif').expect(200);

            expect(res.body.avatarUrl).toMatch(/\.png$/);
        });

        it('раздаёт файл статикой с nosniff и долгим кешем', async () => {
            const {body} = await upload(PNG, 'avatar.png', 'image/png').expect(200);

            const res = await t.http().get(body.avatarUrl).expect(200);

            expect(res.headers['content-type']).toBe('image/png');
            expect(res.headers['x-content-type-options']).toBe('nosniff');
            expect(res.headers['cache-control']).toContain('immutable');
        });

        it('файл другого типа, даже с расширением картинки, — 400', async () => {
            const html = await upload(Buffer.from('<html><script>alert(1)</script></html>'), 'evil.png', 'image/png').expect(400);
            await upload(Buffer.from('%PDF-1.4 fake'), 'doc.pdf', 'application/pdf').expect(400);

            expect(html.body.message).toBe('Аватар должен быть в формате JPEG, PNG или GIF');
        });

        it('без файла — 400', async () => {
            const res = await t.http().put(api('/users/me/avatar')).set('Authorization', bearer(token)).expect(400);

            expect(res.body.message).toBe('Выберите файл');
        });

        it('больше 5 МБ — 413', async () => {
            const res = await upload(Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]), 'big.png', 'image/png').expect(413);

            expect(res.body.message).toBe('Аватар больше 5 МБ');
        });

        it('без токена — 401', async () => {
            await t.http().put(api('/users/me/avatar')).attach('avatar', PNG, 'avatar.png').expect(401);
        });
    });
});
