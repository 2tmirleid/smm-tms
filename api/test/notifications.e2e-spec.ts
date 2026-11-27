import {ProjectEntity} from "../src/entities/project.entity.js";
import {ProjectRole} from "../src/entities/project.member.entity.js";
import {UserEntity, UserRole} from "../src/entities/user.entity.js";
import {WikiReviewReminder} from "../src/notifications/wiki.review.reminder.js";
import {TestApp} from "./utils/test.app.js";

interface Notice {
    id: number;
    type: string;
    actor: {id: number} | null;
    data: Record<string, unknown>;
    direct: boolean;
    read: boolean;
    watchable: boolean;
    project: {key: string};
}

describe('Уведомления и отслеживание', () => {
    let t: TestApp;
    let admin: UserEntity;
    let lead: UserEntity;
    let qa: UserEntity;
    let aqa: UserEntity;
    let writer: UserEntity;
    let project: ProjectEntity;

    const defect = (data: object = {}) => ({
        title: 'Пеня не пересчитывается', steps: ['Сменить тариф'], actualResult: 'Старая ставка', expectedResult: 'Новая ставка',
        severity: 'high', build: '4.9.0', ...data,
    });
    const inbox = async (user: UserEntity, filter = 'all'): Promise<Notice[]> =>
        (await t.as(user).get(`/notifications?filter=${filter}`).expect(200)).body.items;
    const types = async (user: UserEntity, filter = 'all') => (await inbox(user, filter)).map((notice) => notice.type);

    beforeAll(async () => {
        t = await TestApp.create();
    });
    afterAll(() => t.close());
    beforeEach(async () => {
        await t.reset();
        admin = await t.createUser({role: UserRole.Admin});
        lead = await t.createUser({name: 'Лидия', surname: 'Ведущая', username: 'lidia_lead'});
        qa = await t.createUser({name: 'Мария', surname: 'Петрова', username: 'maria_qa'});
        aqa = await t.createUser({name: 'Артём', surname: 'Автотестов', username: 'artem_aqa'});
        writer = await t.createUser({name: 'Ульяна', surname: 'Участникова', username: 'ulyana_wiki'});
        project = await t.createProject(lead, {key: 'BILL', name: 'Биллинг'});
        await t.addMember(project, qa, ProjectRole.Qa);
        await t.addMember(project, aqa, ProjectRole.Aqa);
        await t.addMember(project, writer, ProjectRole.Member);
    });

    it('дефект: лиду — новый; комментарий — автору, упоминание — упомянутому; о своём действии себе не приходит', async () => {
        const created = (await t.as(qa).post('/projects/BILL/defects', defect()).expect(201)).body;
        expect(await types(lead)).toEqual(['defect_created']);
        expect(await types(qa)).toEqual([]);

        await t.as(lead).post(`/projects/BILL/defects/${created.number}/comments`, {body: '@artem_aqa глянь, а @ulyana_wiki тут не при чём'}).expect(201);
        const [comment] = await inbox(qa);
        expect(comment).toMatchObject({type: 'defect_comment', actor: {id: lead.id}, watchable: true, read: false, project: {key: 'BILL'}});
        expect(comment.data).toMatchObject({number: created.number, title: 'Пеня не пересчитывается', excerpt: '@artem_aqa глянь, а @ulyana_wiki тут не при чём'});
        expect(await types(aqa, 'mentions')).toEqual(['mention']);
        // «Участнику» дефекты закрыты — его упоминание здесь ничего не даёт
        expect(await types(writer)).toEqual([]);

        // Статус меняет QA: уведомление лиду (он комментировал, значит отслеживает), автору — нет
        await t.as(qa).patch(`/projects/BILL/defects/${created.number}`, {status: 'fixed'}).expect(200);
        expect((await inbox(lead))[0]).toMatchObject({type: 'defect_status', data: {from: 'new', to: 'fixed'}});
        expect(await types(qa)).toEqual(['defect_comment']);
    });

    it('счётчики, красная точка, прочитать одно и все', async () => {
        const created = (await t.as(qa).post('/projects/BILL/defects', defect()).expect(201)).body;
        await t.as(qa).post(`/projects/BILL/defects/${created.number}/comments`, {body: '@lidia_lead посмотри'}).expect(201);

        expect((await t.as(lead).get('/notifications/summary').expect(200)).body).toEqual({unread: 2, mentions: 1, direct: 0, hasNew: true});
        await t.as(lead).post('/notifications/seen').expect(204);
        expect((await t.as(lead).get('/notifications/summary').expect(200)).body).toMatchObject({unread: 2, hasNew: false});

        const [mention] = await inbox(lead, 'unread');
        await t.as(lead).post(`/notifications/${mention.id}/read`).expect(204);
        await t.as(qa).post(`/notifications/${mention.id}/read`).expect(404);
        expect((await inbox(lead, 'unread')).map((notice) => notice.type)).toEqual(['defect_created']);

        await t.as(lead).post('/notifications/read').expect(204);
        expect((await t.as(lead).get('/notifications/summary').expect(200)).body).toMatchObject({unread: 0});
        expect((await inbox(lead)).every((notice) => notice.read)).toBe(true);
    });

    it('отслеживание: кнопка и «Отписаться» из уведомления; удалили объект — его уведомления пропадают', async () => {
        const created = (await t.as(qa).post('/projects/BILL/defects', defect()).expect(201)).body;
        const watch = `/projects/BILL/watches/defects/${created.number}`;
        expect((await t.as(qa).get(watch).expect(200)).body).toEqual({watching: true, watchers: 1});
        expect((await t.as(aqa).put(watch, {watching: true}).expect(200)).body).toEqual({watching: true, watchers: 2});
        expect((await t.as(lead).get(`${watch}/watchers`).expect(200)).body.map((user: {id: number}) => user.id)).toEqual([aqa.id, qa.id]);
        await t.as(writer).get(watch).expect(403);

        await t.as(lead).post(`/projects/BILL/defects/${created.number}/comments`, {body: 'Первый'}).expect(201);
        const [notice] = await inbox(aqa);
        await t.as(aqa).post(`/notifications/${notice.id}/unwatch`).expect(204);
        await t.as(lead).post(`/projects/BILL/defects/${created.number}/comments`, {body: 'Второй'}).expect(201);
        expect(await types(aqa)).toEqual(['defect_comment']);
        expect((await t.as(aqa).get(watch).expect(200)).body).toEqual({watching: false, watchers: 2});

        await t.as(lead).delete(`/projects/BILL/defects/${created.number}`).expect(204);
        expect(await types(aqa)).toEqual([]);
    });

    it('вики: «Участнику» — комментарии к его странице и упоминания; «устарело» и срок проверки — владельцу', async () => {
        const page = (await t.as(writer).post('/projects/BILL/wiki/pages', {title: 'Стенд ci', sectionId: null}).expect(201)).body;
        await t.as(writer).post(`/projects/BILL/wiki/pages/${page.id}/publish`, {
            title: 'Стенд ci', content: {type: 'doc', content: []}, sectionId: null, ownerId: writer.id, reviewIntervalMonths: 1, tags: [],
        }).expect(200);

        await t.as(qa).post(`/projects/BILL/wiki/pages/${page.id}/comments`, {body: 'Адреса устарели'}).expect(201);
        await t.as(qa).post(`/projects/BILL/wiki/pages/${page.id}/outdated`, {reason: 'Сменился адрес'}).expect(200);
        expect(await types(writer)).toEqual(['wiki_outdated', 'wiki_comment']);
        expect((await inbox(writer, 'direct'))[0].data).toMatchObject({title: 'Стенд ci', reason: 'Сменился адрес'});

        // Правка с «Уведомить отслеживающих»: QA комментировал — отслеживает
        await t.as(writer).post(`/projects/BILL/wiki/pages/${page.id}/publish`, {
            title: 'Стенд ci: адреса', content: {type: 'doc', content: []}, sectionId: null, ownerId: writer.id, reviewIntervalMonths: 1, tags: [], notifyWatchers: true,
        }).expect(200);
        expect((await inbox(qa))[0]).toMatchObject({type: 'wiki_edited', data: {title: 'Стенд ci: адреса', version: 2}});

        // Срок проверки прошёл месяц назад: одно напоминание, повтор — только после новой проверки
        await t.db.query(`UPDATE wiki_pages SET reviewed_at = now() - interval '40 days' WHERE id = $1`, [page.id]);
        const reminder = t.app.get(WikiReviewReminder);
        await reminder.remindDue();
        await reminder.remindDue();
        expect((await types(writer)).filter((type) => type === 'wiki_review_due')).toHaveLength(1);
    });

    it('проект: добавили и сменили роль — самому человеку; админ видит свои уведомления без участия', async () => {
        const newcomer = await t.createUser({name: 'Новый', surname: 'Сотрудник'});
        await t.as(lead).post('/projects/BILL/members', {userId: newcomer.id, role: ProjectRole.Analyst}).expect(201);
        await t.as(admin).patch(`/projects/BILL/members/${newcomer.id}`, {role: ProjectRole.Qa}).expect(200);
        expect((await inbox(newcomer, 'direct')).map((notice) => [notice.type, notice.data.role])).toEqual([['project_role', 'qa'], ['project_added', 'analyst']]);

        const created = (await t.as(admin).post('/projects/BILL/defects', defect()).expect(201)).body;
        await t.as(qa).post(`/projects/BILL/defects/${created.number}/comments`, {body: 'Принято'}).expect(201);
        expect(await types(admin)).toEqual(['defect_comment']);
    });
});
