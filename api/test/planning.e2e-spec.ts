import {ProjectRole} from "../src/entities/project.member.entity.js";
import {TestApp} from "./utils/test.app.js";

describe('Планирование проекта', () => {
    let app: TestApp;
    const url = '/projects/LEFT/planning';
    beforeAll(async () => { app = await TestApp.create(); });
    afterAll(() => app?.close());
    beforeEach(() => app.reset());

    it('разделяет данные по проекту и разделу и защищает от перезаписи старой версией', async () => {
        const lead = await app.createUser();
        const colleague = await app.createUser();
        const outsider = await app.createUser();
        const project = await app.createProject(lead, {key: 'LEFT'});
        await app.addMember(project, colleague, ProjectRole.Qa);
        await app.createProject(outsider, {key: 'RIGHT'});

        const content = {lanes: [{id: 'delivery', title: 'Поставка'}], entries: []};
        const saved = await app.as(lead).put(`${url}/roadmap`, {revision: 0, content}).expect(200);
        expect(saved.body).toEqual({revision: 1, content});
        expect((await app.as(colleague).get(`${url}/roadmap`).expect(200)).body).toEqual(saved.body);
        await app.as(colleague).put(`${url}/roadmap`, {revision: 0, content}).expect(409);
        const updated = {...content, lanes: [{id: 'delivery', title: 'Интеграции'}]};
        await app.as(colleague).put(`${url}/roadmap`, {revision: 1, content: updated}).expect(200);
        await app.as(outsider).get(`${url}/roadmap`).expect(404);
        expect((await app.as(outsider).get('/projects/RIGHT/planning/roadmap').expect(200)).body.revision).toBe(0);
        for (const kind of ['diagrams', 'boards']) {
            const document = {documents: [{id: 'one', title: kind, nodes: [], links: [], strokes: []}]};
            await app.as(colleague).put(`${url}/${kind}`, {revision: 0, content: document}).expect(200);
            expect((await app.as(lead).get(`${url}/${kind}`).expect(200)).body.content).toEqual(document);
        }
        const erDiagram = {id: 'schema', title: 'Схема', tables: [
            {id: 'customers', name: 'customers', schema: 'public', x: 30, y: 30, uniqueGroups: [],
                columns: [{id: 'id', name: 'id', type: 'bigint', pk: true, unique: false, required: true}]},
            {id: 'orders', name: 'orders', schema: 'public', x: 350, y: 30, uniqueGroups: [],
                columns: [{id: 'customer', name: 'customer_id', type: 'bigint', pk: false, unique: false, required: true}]},
        ], links: [{id: 'fk', from: {table: 'orders', columns: ['customer']}, to: {table: 'customers', columns: ['id']}}]};
        const diagrams = (await app.as(lead).get(`${url}/diagrams`).expect(200)).body.content;
        const withErd = {...diagrams, erDiagrams: [erDiagram]};
        await app.as(colleague).put(`${url}/diagrams`, {revision: 1, content: withErd}).expect(200);
        expect((await app.as(lead).get(`${url}/diagrams`).expect(200)).body.content).toEqual(withErd);
        await app.as(colleague).put(`${url}/diagrams`, {revision: 2, content: {erDiagrams: [{id: 'broken'}]}}).expect(400);
        await app.as(colleague).put(`${url}/boards`, {revision: 1, content: {documents: [{}]}}).expect(400);
        const points = Array.from({length: 12_000}, (_, index) => [index, 20]);
        const board = {documents: [{id: 'one', title: 'Доска', nodes: [], links: [], strokes: [{color: '#4652b8', points}]}]};
        await app.as(colleague).put(`${url}/boards`, {revision: 1, content: board}).expect(200);
        expect((await app.as(lead).get(`${url}/roadmap`).expect(200)).body).toEqual({revision: 2, content: updated});
    });
});
