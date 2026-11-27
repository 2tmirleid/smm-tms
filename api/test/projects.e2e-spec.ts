import {existsSync} from "node:fs";
import {basename, join} from "node:path";
import {ProjectEntity} from "../src/entities/project.entity.js";
import {ProjectRole} from "../src/entities/project.member.entity.js";
import {UserEntity, UserRole} from "../src/entities/user.entity.js";
import {api, bearer, TestApp} from "./utils/test.app.js";

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const avatarPath = (avatarUrl: string) => join(process.env.UPLOAD_DIR!, 'avatars', basename(avatarUrl));

describe('Проекты', () => {
    let t: TestApp;
    let admin: UserEntity;
    let lead: UserEntity;
    let qa: UserEntity;
    let outsider: UserEntity;
    let project: ProjectEntity;
    const tokens = new Map<UserEntity, string>();

    beforeAll(async () => {
        t = await TestApp.create();
    });
    afterAll(() => t.close());
    beforeEach(async () => {
        await t.reset();
        admin = await t.createUser({role: UserRole.Admin});
        lead = await t.createUser({name: 'Лидия', surname: 'Ведущая'});
        qa = await t.createUser({name: 'Квентин', surname: 'Тестов'});
        outsider = await t.createUser({name: 'Посторонний', surname: 'Чужой'});
        project = await t.createProject(lead, {key: 'BILL', name: 'Биллинг'});
        await t.addMember(project, qa, ProjectRole.Qa);
        for (const user of [admin, lead, qa, outsider]) tokens.set(user, await t.accessToken(user));
    });

    const as = (user: UserEntity) => ({
        get: (path: string) => t.http().get(api(path)).set('Authorization', bearer(tokens.get(user)!)),
        post: (path: string, body?: object) => t.http().post(api(path)).set('Authorization', bearer(tokens.get(user)!)).send(body),
        patch: (path: string, body: object) => t.http().patch(api(path)).set('Authorization', bearer(tokens.get(user)!)).send(body),
        put: (path: string, body: object) => t.http().put(api(path)).set('Authorization', bearer(tokens.get(user)!)).send(body),
        delete: (path: string) => t.http().delete(api(path)).set('Authorization', bearer(tokens.get(user)!)),
    });

    const keysOf = (res: {body: {key: string}[]}) => res.body.map((p) => p.key).sort();

    describe('создание', () => {
        const newProject = (data: object = {}) => ({key: 'crm', name: 'CRM', color: 'teal', leadId: lead.id, ...data});

        it('админ создаёт проект: ключ заглавными, назначенный пользователь — лид', async () => {
            const res = await as(admin).post('/projects', newProject({description: 'Работа с клиентами'})).expect(201);

            expect(res.body).toMatchObject({
                key: 'CRM', name: 'CRM', description: 'Работа с клиентами', color: 'teal', archived: false,
                membersCount: 1, myRole: null, lead: {id: lead.id, name: 'Лидия'},
            });
        });

        it('создавать может только админ', async () => {
            await as(lead).post('/projects', newProject()).expect(403);
            await t.http().post(api('/projects')).send(newProject()).expect(401);
        });

        it('ключ уникален и проверяется по формату', async () => {
            const taken = await as(admin).post('/projects', newProject({key: 'bill'})).expect(409);
            const invalid = await as(admin).post('/projects', newProject({key: '1BAD'})).expect(400);
            await as(admin).post('/projects', newProject({key: 'A'})).expect(400);

            expect(taken.body.message).toBe('Проект с таким ключом уже есть');
            expect(invalid.body.message).toContain('Ключ: от 2 до 10 латинских букв и цифр, начинается с буквы');
        });

        it('лид должен существовать и быть активным', async () => {
            await as(admin).post('/projects', newProject({leadId: 999_999})).expect(400);
            await t.db.query('UPDATE users SET active = false WHERE id = $1', [outsider.id]);

            const res = await as(admin).post('/projects', newProject({leadId: outsider.id})).expect(400);

            expect(res.body.message).toBe('Нельзя назначить лидом заблокированного пользователя');
        });
    });

    describe('видимость', () => {
        it('админ видит все проекты, остальные — только те, где участвуют', async () => {
            await t.createProject(outsider, {key: 'OTHER'});

            expect(keysOf(await as(admin).get('/projects').expect(200))).toEqual(['BILL', 'OTHER']);
            expect(keysOf(await as(qa).get('/projects').expect(200))).toEqual(['BILL']);
            expect(keysOf(await as(outsider).get('/projects').expect(200))).toEqual(['OTHER']);
        });

        it('сообщает мою роль и с какого времени я в проекте', async () => {
            const res = await as(qa).get('/projects').expect(200);

            expect(res.body[0]).toMatchObject({key: 'BILL', myRole: ProjectRole.Qa, membersCount: 2, lead: {id: lead.id}});
            expect(new Date(res.body[0].myJoinedAt).getTime()).toBeGreaterThan(Date.now() - 60_000);
        });

        it('чужой проект — 404, свой открывается по ключу в любом регистре', async () => {
            await as(outsider).get('/projects/BILL').expect(404);
            await as(qa).get('/projects/bill').expect(200);
        });
    });

    describe('изменение', () => {
        it('лид и админ меняют название, описание и цвет', async () => {
            await as(lead).patch('/projects/BILL', {name: 'Биллинг ЖКХ', color: 'rose'}).expect(200);
            const res = await as(admin).patch('/projects/BILL', {description: 'Начисления и оплаты'}).expect(200);

            expect(res.body).toMatchObject({key: 'BILL', name: 'Биллинг ЖКХ', color: 'rose', description: 'Начисления и оплаты'});
        });

        it('ключ не меняется, а QA менять проект не может', async () => {
            await as(lead).patch('/projects/BILL', {key: 'NEW'}).expect(400);
            const res = await as(qa).patch('/projects/BILL', {name: 'Взлом'}).expect(403);

            expect(res.body.message).toBe('Управлять проектом могут только его лид и администратор');
        });
    });

    describe('аватар', () => {
        const upload = (user: UserEntity, file: Buffer, filename: string) =>
            t.http().put(api('/projects/BILL/avatar')).set('Authorization', bearer(tokens.get(user)!)).attach('avatar', file, filename);

        it('лид и админ загружают JPEG, PNG или GIF; при замене старый файл удаляется', async () => {
            expect((await as(lead).get('/projects/BILL')).body.avatarUrl).toBeNull();

            const first = (await upload(lead, PNG, 'logo.png').expect(200)).body.avatarUrl;
            const second = (await upload(admin, PNG, 'logo.png').expect(200)).body.avatarUrl;
            const listed = (await as(qa).get('/projects')).body;

            expect(second).toMatch(/^\/upload\/avatars\/[0-9a-f-]{36}\.png$/);
            expect(existsSync(avatarPath(first))).toBe(false);
            expect(existsSync(avatarPath(second))).toBe(true);
            expect(listed).toMatchObject([{key: 'BILL', avatarUrl: second}]);
            await t.http().get(second).expect(200);
        });

        it('QA и посторонний — 403 и 404; не картинка — 400, больше 5 МБ — 413', async () => {
            const denied = await upload(qa, PNG, 'logo.png').expect(403);
            await upload(outsider, PNG, 'logo.png').expect(404);
            const html = await upload(lead, Buffer.from('<html></html>'), 'logo.png').expect(400);
            const big = await upload(lead, Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]), 'big.png').expect(413);

            expect(denied.body.message).toBe('Управлять проектом могут только его лид и администратор');
            expect(html.body.message).toBe('Аватар должен быть в формате JPEG, PNG или GIF');
            expect(big.body.message).toBe('Аватар больше 5 МБ');
        });
    });

    describe('архив', () => {
        it('архивирует и возвращает только админ; участники архивный проект не видят', async () => {
            await as(lead).post('/projects/BILL/archive').expect(403);

            const archived = await as(admin).post('/projects/BILL/archive').expect(200);
            expect(archived.body.archived).toBe(true);
            await as(lead).get('/projects/BILL').expect(404);
            expect(keysOf(await as(lead).get('/projects'))).toEqual([]);
            expect(keysOf(await as(admin).get('/projects'))).toEqual([]);
            expect(keysOf(await as(admin).get('/projects?includeArchived=true'))).toEqual(['BILL']);

            await as(admin).post('/projects/BILL/unarchive').expect(200);
            await as(lead).get('/projects/BILL').expect(200);
        });

        it('includeArchived для не-админа ничего не меняет', async () => {
            await as(admin).post('/projects/BILL/archive').expect(200);

            expect(keysOf(await as(lead).get('/projects?includeArchived=true'))).toEqual([]);
        });
    });

    describe('участники', () => {
        it('состав видят все участники, лид — первым', async () => {
            const res = await as(qa).get('/projects/BILL/members').expect(200);

            expect(res.body.map((m: {user: {id: number}; role: string}) => [m.user.id, m.role]))
                .toEqual([[lead.id, ProjectRole.Lead], [qa.id, ProjectRole.Qa]]);
        });

        it('лид добавляет участника, меняет ему роль и убирает из проекта', async () => {
            const added = await as(lead).post('/projects/BILL/members', {userId: outsider.id, role: ProjectRole.Analyst}).expect(201);
            expect(added.body).toMatchObject({user: {id: outsider.id}, role: ProjectRole.Analyst});
            await as(outsider).get('/projects/BILL').expect(200);

            const updated = await as(lead).patch(`/projects/BILL/members/${outsider.id}`, {role: ProjectRole.Aqa}).expect(200);
            expect(updated.body.role).toBe(ProjectRole.Aqa);

            await as(lead).delete(`/projects/BILL/members/${outsider.id}`).expect(204);
            await as(outsider).get('/projects/BILL').expect(404);
        });

        it('нельзя добавить дважды, заблокированного или сразу лидом', async () => {
            await as(lead).post('/projects/BILL/members', {userId: qa.id, role: ProjectRole.Aqa}).expect(409);
            await as(lead).post('/projects/BILL/members', {userId: outsider.id, role: ProjectRole.Lead}).expect(400);
            await t.db.query('UPDATE users SET active = false WHERE id = $1', [outsider.id]);
            await as(lead).post('/projects/BILL/members', {userId: outsider.id, role: ProjectRole.Qa}).expect(400);
        });

        it('лида нельзя понизить или убрать напрямую', async () => {
            const demote = await as(admin).patch(`/projects/BILL/members/${lead.id}`, {role: ProjectRole.Qa}).expect(400);
            const remove = await as(admin).delete(`/projects/BILL/members/${lead.id}`).expect(400);

            expect(demote.body.message).toBe('Роль лида меняется только передачей лидерства');
            expect(remove.body.message).toBe('Нельзя убрать лида — сначала передайте лидерство другому участнику');
        });

        it('участник без роли лида составом не управляет', async () => {
            await as(qa).post('/projects/BILL/members', {userId: outsider.id, role: ProjectRole.Qa}).expect(403);
            await as(qa).delete(`/projects/BILL/members/${lead.id}`).expect(403);
            await as(qa).get('/projects/BILL/candidates').expect(403);
        });

        it('кандидаты — активные пользователи вне проекта, с поиском', async () => {
            const blocked = await t.createUser({name: 'Заблокированный'});
            await t.db.query('UPDATE users SET active = false WHERE id = $1', [blocked.id]);

            const all = await as(lead).get('/projects/BILL/candidates').expect(200);
            const found = await as(lead).get('/projects/BILL/candidates?search=чуж').expect(200);

            expect(all.body.map((u: {id: number}) => u.id).sort((a: number, b: number) => a - b)).toEqual([admin.id, outsider.id].sort((a, b) => a - b));
            expect(found.body.map((u: {id: number}) => u.id)).toEqual([outsider.id]);
        });

        it('заблокированный участник остаётся в проекте с пометкой', async () => {
            await t.db.query('UPDATE users SET active = false WHERE id = $1', [qa.id]);

            const res = await as(lead).get('/projects/BILL/members').expect(200);

            expect(res.body.find((m: {user: {id: number}}) => m.user.id === qa.id).user.active).toBe(false);
        });
    });

    describe('передача лидерства', () => {
        it('новый лид получает права, прежний — выбранную роль и теряет управление', async () => {
            const res = await as(lead).put('/projects/BILL/lead', {userId: qa.id, previousLeadRole: ProjectRole.Aqa}).expect(200);

            expect(res.body.map((m: {user: {id: number}; role: string}) => [m.user.id, m.role]))
                .toEqual([[qa.id, ProjectRole.Lead], [lead.id, ProjectRole.Aqa]]);
            await as(lead).patch('/projects/BILL', {name: 'Уже не мой'}).expect(403);
            await as(qa).patch('/projects/BILL', {name: 'Теперь мой'}).expect(200);
        });

        it('лидом можно сделать только активного участника проекта', async () => {
            await as(admin).put('/projects/BILL/lead', {userId: outsider.id, previousLeadRole: ProjectRole.Qa}).expect(404);
            await as(admin).put('/projects/BILL/lead', {userId: lead.id, previousLeadRole: ProjectRole.Qa}).expect(400);
            await t.db.query('UPDATE users SET active = false WHERE id = $1', [qa.id]);
            await as(admin).put('/projects/BILL/lead', {userId: qa.id, previousLeadRole: ProjectRole.Qa}).expect(400);
        });

        it('лид в проекте всегда один — даже напрямую в базе', async () => {
            await expect(t.db.query(
                `UPDATE project_members SET role = 'lead' WHERE project_id = $1 AND user_id = $2`, [project.id, qa.id],
            )).rejects.toThrow(/UQ_project_members_one_lead/);
        });
    });
});
