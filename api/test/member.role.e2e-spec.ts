import {ProjectEntity} from "../src/entities/project.entity.js";
import {ProjectRole} from "../src/entities/project.member.entity.js";
import {UserEntity, UserRole} from "../src/entities/user.entity.js";
import {TestApp} from "./utils/test.app.js";

describe('Роль «Участник» — только вики проекта', () => {
    let t: TestApp;
    let admin: UserEntity;
    let lead: UserEntity;
    let member: UserEntity;
    let project: ProjectEntity;

    beforeAll(async () => {
        t = await TestApp.create();
    });
    afterAll(() => t.close());
    beforeEach(async () => {
        await t.reset();
        admin = await t.createUser({role: UserRole.Admin});
        lead = await t.createUser({name: 'Лидия', surname: 'Ведущая'});
        member = await t.createUser({name: 'Ульяна', surname: 'Участникова'});
        project = await t.createProject(lead, {key: 'BILL', name: 'Биллинг'});
    });

    it('лид и админ назначают роль «Участник» добавлением и сменой роли', async () => {
        await t.as(lead).post('/projects/BILL/members', {userId: member.id, role: ProjectRole.Member}).expect(201);
        const other = await t.createUser({name: 'Квентин', surname: 'Тестов'});
        await t.as(admin).post('/projects/BILL/members', {userId: other.id, role: ProjectRole.Qa}).expect(201);
        await t.as(admin).patch(`/projects/BILL/members/${other.id}`, {role: ProjectRole.Member}).expect(200);

        const members = (await t.as(member).get('/projects/BILL/members').expect(200)).body;
        expect(members.map((item: {role: string}) => item.role).sort()).toEqual(['lead', 'member', 'member']);
    });

    it('видит проект и ведёт вики: страницы, разделы, комментарии, блоки TMS на страницах', async () => {
        await t.addMember(project, member, ProjectRole.Member);
        const card = (await t.as(member).get('/projects/BILL').expect(200)).body;
        expect(card.myRole).toBe('member');
        expect((await t.as(member).get('/projects').expect(200)).body.map((item: {key: string}) => item.key)).toEqual(['BILL']);

        const section = (await t.as(member).post('/projects/BILL/wiki/sections', {name: 'Стенды', parentId: null}).expect(201)).body;
        const page = (await t.as(member).post('/projects/BILL/wiki/pages', {title: 'Стенд ci', sectionId: section.id}).expect(201)).body;
        await t.as(member).post(`/projects/BILL/wiki/pages/${page.id}/publish`, {
            title: 'Стенд ci: инструкция', content: {type: 'doc', content: [{type: 'paragraph', content: [{type: 'text', text: 'Адреса'}]}]},
            sectionId: section.id, ownerId: member.id, reviewIntervalMonths: 3, tags: [], changeNote: null,
        }).expect(200);
        await t.as(member).post(`/projects/BILL/wiki/pages/${page.id}/comments`, {body: 'Проверил адреса'}).expect(201);

        expect((await t.as(member).get('/projects/BILL/wiki/embeds/defects').expect(200)).body).toEqual([]);
        await t.as(member).get('/projects/BILL/wiki/embeds/defects/1').expect(404);
    });

    it('участнику доступна wiki, а отдельный раздел дефектов закрыт', async () => {
        await t.addMember(project, member, ProjectRole.Member);
        await t.as(member).get('/projects/BILL/defects').expect(403);
    });

    it('админ, даже без участия в проекте, видит всё как раньше', async () => {
        await t.as(admin).get('/projects/BILL/defects').expect(200);
        await t.as(admin).get('/projects/BILL/wiki/sections').expect(200);
    });
});
