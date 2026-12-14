import {ProjectRole} from "../src/entities/project.member.entity.js";
import {TestApp} from "./utils/test.app.js";

describe('Задачи проекта', () => {
    let app: TestApp;
    const left = '/projects/LEFT/tasks';
    const right = '/projects/RIGHT/tasks';

    beforeAll(async () => { app = await TestApp.create(); });
    afterAll(() => app?.close());
    beforeEach(() => app.reset());

    it('нумерует параллельные создания в проекте и изолирует задачи и исполнителей', async () => {
        const lead = await app.createUser();
        const qa = await app.createUser();
        const analyst = await app.createUser();
        const outsider = await app.createUser();
        const project = await app.createProject(lead, {key: 'LEFT'});
        await app.addMember(project, qa, ProjectRole.Qa);
        await app.addMember(project, analyst, ProjectRole.Analyst);
        await app.createProject(outsider, {key: 'RIGHT'});

        const created = await Promise.all([
            app.as(qa).post(left, {title: 'Проверить отчёт', assigneeIds: [qa.id, analyst.id]}).expect(201),
            app.as(qa).post(left, {title: 'Исправить отчёт', type: 'bug', priority: 'critical'}).expect(201),
        ]);
        expect(created.map(({body}) => body.number).sort((a, b) => a - b)).toEqual([1, 2]);
        const assignees = created[0].body.assignees as {id: number}[];
        expect(assignees.map(({id}) => id).sort((a, b) => a - b)).toEqual([qa.id, analyst.id].sort((a, b) => a - b));
        expect(created[0].body.author.id).toBe(qa.id);
        expect((await app.as(outsider).post(right, {title: 'Отдельная задача'}).expect(201)).body.number).toBe(1);
        expect((await app.as(outsider).get(right).expect(200)).body).toHaveLength(1);
        await app.as(outsider).get(left).expect(404);
        await app.as(qa).post(left, {title: 'Чужой исполнитель', assigneeIds: [outsider.id]}).expect(400);

        const number = created[0].body.number;
        const analyzed = await app.as(analyst).patch(`${left}/${number}`, {status: 'analysis'}).expect(200);
        expect(analyzed.body.status).toBe('analysis');
        expect((await app.as(analyst).get(`${left}/${number}`).expect(200)).body.status).toBe('analysis');
        const moved = await app.as(analyst).patch(`${left}/${number}`, {status: 'review'}).expect(200);
        expect(moved.body.status).toBe('review');
        expect(moved.body.assignees).toHaveLength(2);
        expect((await app.as(qa).patch(`${left}/${number}`, {assigneeIds: []}).expect(200)).body.assignees).toEqual([]);
    });

    it('связывает задачи в обе стороны, хранит комментарии и выдаёт файлы задачи', async () => {
        const lead = await app.createUser();
        const qa = await app.createUser();
        const project = await app.createProject(lead, {key: 'LEFT'});
        await app.addMember(project, qa, ProjectRole.Qa);
        await app.createProject(lead, {key: 'RIGHT'});
        await app.as(qa).post(left, {title: 'Первая'}).expect(201);
        await app.as(qa).post(left, {title: 'Вторая'}).expect(201);
        await app.as(lead).post(right, {title: 'Первая в другом проекте'}).expect(201);
        await app.as(lead).post(right, {title: 'Вторая в другом проекте'}).expect(201);
        const foreign = await app.as(lead).post(right, {title: 'Чужая'}).expect(201);

        await app.as(qa).put(`${left}/1/links`, {number: 1}).expect(400);
        await app.as(qa).put(`${left}/1/links`, {number: foreign.body.number}).expect(404);
        await app.as(qa).put(`${left}/1/links`, {number: 2}).expect(200);
        const reverse = await app.as(qa).put(`${left}/2/links`, {number: 1}).expect(200);
        expect(reverse.body.links).toEqual([{number: 1, title: 'Первая'}]);
        expect((await app.as(lead).get(`${right}/1`).expect(200)).body.links).toEqual([]);
        await app.as(qa).delete(`${left}/2/links/1`).expect(200);
        expect((await app.as(qa).get(`${left}/1`).expect(200)).body.links).toEqual([]);

        const {body: comment} = await app.as(qa).post(`${left}/1/comments`, {body: 'Проверил'}).expect(201);
        await app.as(lead).patch(`${left}/1/comments/${comment.id}`, {body: 'Замена'}).expect(403);
        await app.as(qa).patch(`${left}/1/comments/${comment.id}`, {body: 'Уточнение'}).expect(200);
        expect((await app.as(qa).get(`${left}/1/comments`).expect(200)).body[0].body).toBe('Уточнение');
        await app.as(lead).delete(`${left}/1/comments/${comment.id}`).expect(204);

        const {body: file} = await app.as(qa).upload(`${left}/1/attachments`, Buffer.from('report'), 'report.txt').expect(201);
        expect((await app.as(qa).get(`${left}/1/attachments`).expect(200)).body[0].fileName).toBe('report.txt');
        await app.http().get(file.url).expect(200);
        await app.as(qa).delete(`${left}/2/attachments/${file.id}`).expect(404);
        await app.as(qa).delete(`${left}/1/attachments/${file.id}`).expect(204);
    });
});
