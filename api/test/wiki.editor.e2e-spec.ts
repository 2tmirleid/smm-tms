import {existsSync} from "node:fs";
import {join} from "node:path";
import {ProjectEntity} from "../src/entities/project.entity.js";
import {ProjectRole} from "../src/entities/project.member.entity.js";
import {UserEntity, UserRole} from "../src/entities/user.entity.js";
import {TestApp} from "./utils/test.app.js";

const text = (value: string, marks?: object[]) => ({type: 'text', text: value, ...(marks ? {marks} : {})});
const paragraph = (...content: object[]) => ({type: 'paragraph', content});
const doc = (...content: object[]) => ({type: 'doc', content});

describe('Вики: редактор', () => {
    let t: TestApp;
    let lead: UserEntity;
    let qa: UserEntity;
    let analyst: UserEntity;
    let project: ProjectEntity;
    let page: {id: number};

    beforeAll(async () => {
        t = await TestApp.create();
    });
    afterAll(() => t.close());
    beforeEach(async () => {
        await t.reset();
        lead = await t.createUser({name: 'Лидия', surname: 'Ведущая'});
        qa = await t.createUser({name: 'Квентин', surname: 'Тестов'});
        analyst = await t.createUser({name: 'Анна', surname: 'Литикова'});
        project = await t.createProject(lead, {key: 'BILL', name: 'Биллинг'});
        await t.addMember(project, qa, ProjectRole.Qa);
        await t.addMember(project, analyst, ProjectRole.Analyst);
        page = (await t.as(analyst).post(pages, {title: 'Импорт реестров'}).expect(201)).body;
    });

    const pages = '/projects/BILL/wiki/pages';
    const fields = (extra: object = {}) => ({
        title: 'Импорт реестров: как тестировать',
        content: doc(paragraph(text('Реестры приходят в CP866.'))),
        sectionId: null,
        ownerId: analyst.id,
        reviewIntervalMonths: 3,
        tags: [' Импорт ', 'реестры', 'импорт'],
        ...extra,
    });

    it('черновик сохраняют те, кто правит; видят его только они', async () => {
        const saved = (await t.as(analyst).put(`${pages}/${page.id}/draft`, fields({title: ''})).expect(200)).body;
        await t.as(qa).put(`${pages}/${page.id}/draft`, fields()).expect(403);
        const bad = await t.as(analyst).put(`${pages}/${page.id}/draft`, fields({content: {type: 'paragraph'}})).expect(400);

        const mine = (await t.as(analyst).get(`${pages}/${page.id}`)).body;
        const other = (await t.as(qa).get(`${pages}/${page.id}`)).body;
        expect(new Date(saved.draftSavedAt).getTime()).toBeLessThanOrEqual(Date.now());
        expect(mine.draft).toMatchObject({title: '', reviewIntervalMonths: 3, savedBy: {id: analyst.id}});
        expect(other.draft).toBeNull();
        expect(bad.body.message).toEqual(['Текст страницы не распознан или слишком большой']);

        await t.as(analyst).delete(`${pages}/${page.id}/draft`).expect(204);
        expect((await t.as(analyst).get(`${pages}/${page.id}`)).body.draft).toBeNull();
    });

    it('публикация: версия 1, текст, метки, описание изменения, черновик очищен', async () => {
        const section = (await t.as(lead).post('/projects/BILL/wiki/sections', {name: 'Фичи'}).expect(201)).body;
        await t.as(analyst).put(`${pages}/${page.id}/draft`, fields()).expect(200);
        const empty = await t.as(analyst).post(`${pages}/${page.id}/publish`, fields({title: ' '})).expect(400);
        const published = (await t.as(analyst).post(`${pages}/${page.id}/publish`,
            fields({sectionId: section.id, ownerId: qa.id, changeNote: 'Первая версия'})).expect(200)).body;
        const listed = (await t.as(lead).get(pages)).body;

        expect(empty.body.message).toEqual(['Укажите название страницы']);
        expect(published).toMatchObject({
            title: 'Импорт реестров: как тестировать',
            status: 'actual',
            version: 1,
            sectionId: section.id,
            owner: {id: qa.id},
            editedBy: {id: analyst.id},
            tags: ['импорт', 'реестры'],
            changeNote: 'Первая версия',
            excerpt: 'Реестры приходят в CP866.',
            reviewIntervalMonths: 3,
            draft: null,
        });
        expect(published.publishedAt).not.toBeNull();
        expect(listed[0]).toMatchObject({changeNote: 'Первая версия', tags: ['импорт', 'реестры']});
    });

    it('без правок текста — без новой версии; правка — новая версия в истории; отметка «устарело» снимается', async () => {
        await t.as(analyst).post(`${pages}/${page.id}/publish`, fields({changeNote: 'Первая'})).expect(200);
        await t.as(qa).post(`${pages}/${page.id}/outdated`, {reason: 'кодировки поменялись'}).expect(200);
        const same = (await t.as(lead).post(`${pages}/${page.id}/publish`, fields({reviewIntervalMonths: 6})).expect(200)).body;
        const changed = (await t.as(lead).post(`${pages}/${page.id}/publish`,
            fields({content: doc(paragraph(text('Ещё и UTF-8.'))), changeNote: 'Добавил UTF-8'})).expect(200)).body;

        const versions = (await t.as(qa).get(`${pages}/${page.id}/versions`).expect(200)).body;
        const first = (await t.as(qa).get(`${pages}/${page.id}/versions/1`).expect(200)).body;
        await t.as(qa).get(`${pages}/${page.id}/versions/9`).expect(404);

        expect(same).toMatchObject({version: 1, status: 'actual', reviewIntervalMonths: 6, outdatedReason: null});
        expect(changed).toMatchObject({version: 2, changeNote: 'Добавил UTF-8', editedBy: {id: lead.id}, excerpt: 'Ещё и UTF-8.'});
        expect(versions).toMatchObject([
            {version: 2, changeNote: 'Добавил UTF-8', author: {id: lead.id}},
            {version: 1, changeNote: 'Первая', author: {id: analyst.id}},
        ]);
        expect(first.content).toEqual(fields().content);
    });

    it('публикуют только те, кто правит; владелец — участник; раздел — из проекта', async () => {
        await t.as(qa).post(`${pages}/${page.id}/publish`, fields()).expect(403);
        const owner = await t.as(analyst).post(`${pages}/${page.id}/publish`, fields({ownerId: 999})).expect(400);
        await t.as(analyst).post(`${pages}/${page.id}/publish`, fields({sectionId: 999})).expect(404);

        expect(owner.body.message).toBe('Владельцем может быть только участник проекта');
    });

    it('админ системы не участник проекта — остаётся владельцем своей страницы, но чужого не участника не назначить', async () => {
        const admin = await t.createUser({role: UserRole.Admin});
        const outsider = await t.createUser();
        const own = (await t.as(admin).post(pages, {title: 'Регламент'}).expect(201)).body;

        const published = (await t.as(admin).post(`${pages}/${own.id}/publish`, fields({ownerId: admin.id})).expect(200)).body;
        const denied = await t.as(admin).post(`${pages}/${own.id}/publish`, fields({ownerId: outsider.id})).expect(400);
        await t.as(admin).patch(`${pages}/${own.id}`, {ownerId: admin.id, reviewIntervalMonths: 6}).expect(200);

        expect(published).toMatchObject({version: 1, owner: {id: admin.id}});
        expect(denied.body.message).toBe('Владельцем может быть только участник проекта');
    });

    it('ссылки в тексте на другие страницы вики — «Ссылаются» у той страницы', async () => {
        const target = (await t.as(lead).post(pages, {title: 'Глоссарий'}).expect(201)).body;
        const link = (href: string) => text('глоссарий', [{type: 'link', attrs: {href}}]);
        await t.as(analyst).post(`${pages}/${page.id}/publish`, fields({
            content: doc(paragraph(link(`https://tms.example.ru/projects/bill/wiki/${target.id}#термины`), link(`/projects/BILL/wiki/${page.id}`), link('https://example.com/wiki/1'))),
        })).expect(200);

        const backlinks = (await t.as(qa).get(`${pages}/${target.id}`)).body.backlinks;
        const own = (await t.as(qa).get(`${pages}/${page.id}`)).body.backlinks;
        expect(backlinks).toEqual([{id: page.id, title: 'Импорт реестров: как тестировать'}]);
        expect(own).toEqual([]);
    });

    it('вложения загружают те, кто правит; они в странице со ссылкой; при удалении страницы файлы уходят с диска', async () => {
        const image = (await t.as(analyst).upload(`${pages}/${page.id}/attachments`, Buffer.from('png'), 'schema.png').expect(201)).body;
        await t.as(qa).upload(`${pages}/${page.id}/attachments`, Buffer.from('x'), 'x.txt').expect(403);
        const details = (await t.as(qa).get(`${pages}/${page.id}`)).body;
        const [{storage_name: storageName}] = await t.db.query(`SELECT storage_name FROM attachments WHERE id = $1`, [image.id]);
        const filePath = join(process.env.UPLOAD_DIR!, 'attachments', storageName);

        expect(details.attachments).toMatchObject([{id: image.id, fileName: 'schema.png'}]);
        expect(details.attachments[0].url).toMatch(/^\/api\/v1\/attachments\//);
        await t.as(qa).delete(`${pages}/${page.id}/attachments/${image.id}`).expect(403);
        expect(existsSync(filePath)).toBe(true);

        await t.as(lead).delete(`${pages}/${page.id}`).expect(204);
        expect(existsSync(filePath)).toBe(false);
    });

});
