import {existsSync} from "node:fs";
import {join} from "node:path";
import {ProjectEntity} from "../src/entities/project.entity.js";
import {ProjectRole} from "../src/entities/project.member.entity.js";
import {UserEntity} from "../src/entities/user.entity.js";
import {TestApp} from "./utils/test.app.js";

describe('Вики: шаблоны', () => {
    let t: TestApp;
    let lead: UserEntity;
    let qa: UserEntity;
    let analyst: UserEntity;
    let project: ProjectEntity;
    let source: {id: number};
    let imageId: number;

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

        source = (await t.as(qa).post(pages, {title: '[Название стенда]: инструкция', reviewIntervalMonths: 1}).expect(201)).body;
        imageId = (await t.as(qa).upload(`${pages}/${source.id}/attachments`, Buffer.from('png'), 'schema.png').expect(201)).body.id;
        await t.as(qa).post(`${pages}/${source.id}/publish`, {
            title: '[Название стенда]: инструкция',
            content: doc(paragraph('[Ответственный] · [канал]'), {type: 'wikiImage', attrs: {attachmentId: imageId, alt: 'schema.png'}}),
            sectionId: null, ownerId: qa.id, reviewIntervalMonths: 1, tags: [],
        }).expect(200);
    });

    const pages = '/projects/BILL/wiki/pages';
    const templates = '/projects/BILL/wiki/templates';
    const paragraph = (text: string) => ({type: 'paragraph', content: [{type: 'text', text}]});
    const doc = (...content: object[]) => ({type: 'doc', content});
    const imageOf = (content: {content: {type: string; attrs?: {attachmentId: number}}[]}) =>
        content.content.find((node) => node.type === 'wikiImage')?.attrs?.attachmentId;
    const filePath = async (id: number) => {
        const [{storage_name: name}] = await t.db.query(`SELECT storage_name FROM attachments WHERE id = $1`, [id]);
        return join(process.env.UPLOAD_DIR!, 'attachments', name);
    };
    const makeTemplate = async () => (await t.as(lead).post(`${pages}/${source.id}/template`,
        {name: 'Инструкция к стенду', description: 'Адреса, учётки, кто отвечает', icon: 'server'}).expect(201)).body;

    it('шаблон из страницы делает лид: копия текста, названия и срока, картинки — своими копиями', async () => {
        const denied = await t.as(qa).post(`${pages}/${source.id}/template`, {name: 'Мой', icon: 'file'}).expect(403);
        const template = await makeTemplate();
        const listed = (await t.as(analyst).get(templates).expect(200)).body;
        const ownImage = imageOf(template.content);

        expect(denied.body.message).toBe('Шаблоны делают и меняют только лид проекта и администратор');
        expect(template).toMatchObject({
            name: 'Инструкция к стенду', icon: 'server', pageTitle: '[Название стенда]: инструкция', reviewIntervalMonths: 1, usageCount: 0,
            createdBy: {id: lead.id}, attachments: [{fileName: 'schema.png'}],
        });
        expect(ownImage).not.toBe(imageId);
        expect(template.attachments[0].id).toBe(ownImage);
        expect(listed).toMatchObject([{id: template.id, name: 'Инструкция к стенду'}]);
        expect(listed[0].content).toBeUndefined();
    });

    it('страница по шаблону — любой участник: черновик с текстом шаблона и своей копией картинки', async () => {
        const template = await makeTemplate();
        const page = (await t.as(analyst).post(pages, {title: 'ci-stand: инструкция', templateId: template.id, reviewIntervalMonths: 1}).expect(201)).body;
        const counted = (await t.as(analyst).get(`${templates}/${template.id}`)).body;
        await t.as(analyst).post(pages, {title: 'Ещё', templateId: 999}).expect(404);

        expect(page).toMatchObject({title: 'ci-stand: инструкция', status: 'draft', version: 0, excerpt: '[Ответственный] · [канал]', owner: {id: analyst.id}});
        expect(page.attachments).toHaveLength(1);
        expect(imageOf(page.content)).toBe(page.attachments[0].id);
        expect(imageOf(page.content)).not.toBe(imageOf(template.content));
        expect(counted.usageCount).toBe(1);
    });

    it('меняет и удаляет лид; страницы по шаблону остаются, файлы шаблона уходят с диска; без исходной страницы шаблон живёт', async () => {
        const template = await makeTemplate();
        const page = (await t.as(qa).post(pages, {title: 'По шаблону', templateId: template.id}).expect(201)).body;
        const templateFile = await filePath(imageOf(template.content)!);

        await t.as(qa).patch(`${templates}/${template.id}`, {name: 'Взлом'}).expect(403);
        const renamed = (await t.as(lead).patch(`${templates}/${template.id}`, {name: 'Стенд', description: null, icon: 'book'}).expect(200)).body;
        await t.as(qa).delete(`${pages}/${source.id}`).expect(204);
        expect((await t.as(qa).get(`${templates}/${template.id}`).expect(200)).body.name).toBe('Стенд');

        await t.as(qa).delete(`${templates}/${template.id}`).expect(403);
        await t.as(lead).delete(`${templates}/${template.id}`).expect(204);

        expect(renamed).toMatchObject({name: 'Стенд', description: null, icon: 'book'});
        expect(existsSync(templateFile)).toBe(false);
        expect((await t.as(qa).get(`${pages}/${page.id}`).expect(200)).body.attachments).toHaveLength(1);
        expect((await t.as(qa).get(templates)).body).toEqual([]);
    });

    it('значок — из списка, название обязательно', async () => {
        const res = await t.as(lead).post(`${pages}/${source.id}/template`, {name: ' ', icon: 'rocket'}).expect(400);

        expect(res.body.message).toEqual(expect.arrayContaining(['Укажите название шаблона', 'Неизвестный значок шаблона']));
    });
});
