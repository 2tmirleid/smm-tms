import {ProjectEntity} from "../src/entities/project.entity.js";
import {ProjectRole} from "../src/entities/project.member.entity.js";
import {UserEntity, UserRole} from "../src/entities/user.entity.js";
import {TestApp} from "./utils/test.app.js";

describe('Дефекты', () => {
    let t: TestApp;
    let admin: UserEntity;
    let lead: UserEntity;
    let qa: UserEntity;
    let analyst: UserEntity;
    let project: ProjectEntity;

    const base = '/projects/BILL/defects';
    const defect = (data: object = {}) => ({
        title: 'Отклонённые строки без причины',
        steps: ['Открыть импорт', 'Загрузить файл'],
        actualResult: 'У строки 17 нет причины',
        expectedResult: 'У каждой строки есть причина',
        severity: 'high',
        build: '4.9.0-rc3',
        ...data,
    });
    const create = async (data: object = {}, user = qa) => (await t.as(user).post(base, defect(data)).expect(201)).body;

    beforeAll(async () => {
        t = await TestApp.create();
    });
    afterAll(() => t.close());
    beforeEach(async () => {
        await t.reset();
        admin = await t.createUser({role: UserRole.Admin});
        lead = await t.createUser({name: 'Лидия', surname: 'Ведущая'});
        qa = await t.createUser({name: 'Квентин', surname: 'Тестов'});
        analyst = await t.createUser({name: 'Анна', surname: 'Литикова'});
        project = await t.createProject(lead, {key: 'BILL', name: 'Биллинг'});
        await t.addMember(project, qa, ProjectRole.Qa);
        await t.addMember(project, analyst, ProjectRole.Analyst);
    });

    describe('заведение', () => {
        it('QA создаёт дефект, загружает вложение и видит начальный статус', async () => {
            const created = await create({stand: ' stage-2 '});
            const attachment = (await t.as(qa).upload(`${base}/${created.number}/attachments`, Buffer.from('скрин'), 'report.png')
                .expect(201)).body;
            await t.http().get(attachment.url).expect(200);

            expect(created).toMatchObject({
                number: 1, status: 'new', stand: 'stage-2', createdBy: {id: qa.id},
                statusChanges: [{from: null, to: 'new', author: {id: qa.id}}],
            });
            expect(created).not.toHaveProperty('jiraLink');
            expect(created).not.toHaveProperty('links');
            expect((await t.as(qa).get('/projects').expect(200)).body[0].openDefectsCount).toBe(1);
        });

        it('проверяет обязательные поля и отклоняет удалённые поля', async () => {
            await t.as(qa).post(base, defect({jiraLink: 'BLNG-1'})).expect(400);
            await t.as(qa).post(base, defect({links: [{scenarioNumber: 1}]})).expect(400);
            await t.as(qa).post(`${base}/1/links`, {scenarioNumber: 1}).expect(404);
            const empty = await t.as(qa).post(base, {title: ' '}).expect(400);

            expect(empty.body.message).toEqual(expect.arrayContaining([
                'Укажите название', 'Добавьте хотя бы один шаг воспроизведения', 'Опишите фактический результат',
                'Опишите ожидаемый результат', 'Выберите серьёзность', 'Укажите сборку',
            ]));
        });

    });

    describe('права', () => {
        it('заводят лид, QA и AQA; аналитик смотрит и комментирует; удаляет лид', async () => {
            const denied = await t.as(analyst).post(base, defect()).expect(403);
            const bug = await create();
            await t.as(analyst).get(`${base}/${bug.number}`).expect(200);
            await t.as(analyst).patch(`${base}/1`, {status: 'closed'}).expect(403);
            const comment = (await t.as(analyst).post(`${base}/1/comments`, {body: 'Воспроизводится и у меня'}).expect(201)).body;
            await t.as(qa).delete(`${base}/1/comments/${comment.id}`).expect(403);
            await t.as(lead).delete(`${base}/1/comments/${comment.id}`).expect(204);
            await t.as(qa).delete(`${base}/1`).expect(403);
            await t.as(admin).delete(`${base}/1`).expect(204);
            await t.as(qa).get(`${base}/1`).expect(404);

            expect(denied.body.message).toBe('Заводить и менять дефекты могут лид, QA и AQA проекта');
        });
    });

    describe('история статусов', () => {
        it('статус меняется на любой, каждая смена — в истории', async () => {
            await create();

            await t.as(qa).patch(`${base}/1`, {status: 'closed'}).expect(200);
            await t.as(lead).patch(`${base}/1`, {title: 'Новое название'}).expect(200);
            const reopened = (await t.as(lead).patch(`${base}/1`, {status: 'reopened'}).expect(200)).body;

            expect(reopened.statusChanges.map((change: {from: string | null; to: string}) => [change.from, change.to]))
                .toEqual([[null, 'new'], ['new', 'closed'], ['closed', 'reopened']]);
            expect(reopened.title).toBe('Новое название');
        });

    });
});
