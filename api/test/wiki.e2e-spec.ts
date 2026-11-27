import {ProjectEntity} from "../src/entities/project.entity.js";
import {ProjectRole} from "../src/entities/project.member.entity.js";
import {UserEntity, UserRole} from "../src/entities/user.entity.js";
import {TestApp} from "./utils/test.app.js";

const DOC = {
    type: 'doc',
    content: [
        {type: 'heading', attrs: {level: 2}, content: [{type: 'text', text: 'Форматы и кодировки'}]},
        {type: 'paragraph', content: [{type: 'text', text: 'Реестры приходят в '}, {type: 'text', marks: [{type: 'bold'}], text: 'CP866'}, {type: 'text', text: ' и UTF-8.'}]},
    ],
};

describe('Вики', () => {
    let t: TestApp;
    let admin: UserEntity;
    let lead: UserEntity;
    let qa: UserEntity;
    let analyst: UserEntity;
    let outsider: UserEntity;
    let project: ProjectEntity;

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
        outsider = await t.createUser({name: 'Посторонний', surname: 'Чужой'});
        project = await t.createProject(lead, {key: 'BILL', name: 'Биллинг'});
        await t.addMember(project, qa, ProjectRole.Qa);
        await t.addMember(project, analyst, ProjectRole.Analyst);
    });

    const sections = '/projects/BILL/wiki/sections';
    const pages = '/projects/BILL/wiki/pages';
    const createSection = async (user: UserEntity, name: string, parentId: number | null = null) =>
        (await t.as(user).post(sections, {name, parentId}).expect(201)).body;
    const createPage = async (user: UserEntity, title: string, sectionId: number | null = null, extra: object = {}) =>
        (await t.as(user).post(pages, {title, sectionId, ...extra}).expect(201)).body;
    /** Публикации и текста через API пока нет — их появление проверяют тесты редактора */
    const publish = (id: number, fields: Record<string, unknown> = {}) =>
        t.db.query(`UPDATE wiki_pages SET published_at = $2, version = 1, content = $3, content_text = $4 WHERE id = $1`,
            [id, fields.publishedAt ?? new Date(), DOC, 'Форматы и кодировки\nРеестры приходят в CP866 и UTF-8.']);

    describe('разделы', () => {
        it('создаёт, переименовывает и вкладывает любой участник, даже аналитик', async () => {
            const start = await createSection(analyst, 'Начало работы');
            const stands = await createSection(qa, 'Стенды', start.id);
            await t.as(analyst).patch(`${sections}/${stands.id}`, {name: 'Стенды и окружения'}).expect(200);
            await t.as(analyst).post(`${sections}/${stands.id}/move`, {sectionId: null, position: 0}).expect(204);

            const listed = (await t.as(qa).get(sections).expect(200)).body;
            expect(listed).toEqual([
                {id: stands.id, parentId: null, name: 'Стенды и окружения', position: 0},
                {id: start.id, parentId: null, name: 'Начало работы', position: 1},
            ]);
        });

        it('нельзя вложить раздел в самого себя; посторонний не видит, в архивном проекте не меняют', async () => {
            const parent = await createSection(lead, 'Родитель');
            const child = await createSection(lead, 'Ребёнок', parent.id);

            const cycle = await t.as(lead).post(`${sections}/${parent.id}/move`, {sectionId: child.id, position: 0}).expect(400);
            await t.as(outsider).get(sections).expect(404);
            await t.as(admin).post('/projects/BILL/archive').expect(200);
            const archived = await t.as(admin).post(sections, {name: 'Новый'}).expect(403);

            expect(cycle.body.message).toBe('Нельзя переместить раздел внутрь него самого');
            expect(archived.body.message).toBe('Проект в архиве — его можно только смотреть');
        });

        it('при удалении раздела его разделы и страницы переходят к родителю, ничего не пропадает', async () => {
            const root = await createSection(lead, 'Процессы');
            const doomed = await createSection(lead, 'Старое', root.id);
            const nested = await createSection(lead, 'Вложенный', doomed.id);
            const sibling = await createPage(lead, 'Соседняя', root.id);
            const inner = await createPage(lead, 'Внутренняя', doomed.id);

            await t.as(analyst).delete(`${sections}/${doomed.id}`).expect(204);

            const listed = (await t.as(qa).get(sections)).body;
            const tree = (await t.as(qa).get(pages)).body;
            expect(listed.find((section: {id: number}) => section.id === nested.id)).toMatchObject({parentId: root.id});
            expect(listed.some((section: {id: number}) => section.id === doomed.id)).toBe(false);
            expect(tree.map((page: {id: number; sectionId: number; position: number}) => [page.id, page.sectionId, page.position]))
                .toEqual([[sibling.id, root.id, 0], [inner.id, root.id, 1]]);
        });
    });

    describe('страницы', () => {
        it('создаёт любой участник: черновик, владелец — автор, без текста', async () => {
            const section = await createSection(lead, 'Стенды');
            const page = await createPage(analyst, 'ci-stand: инструкция', section.id, {reviewIntervalMonths: 1});

            expect(page).toMatchObject({
                title: 'ci-stand: инструкция',
                sectionId: section.id,
                status: 'draft',
                version: 0,
                excerpt: '',
                owner: {id: analyst.id},
                createdBy: {id: analyst.id},
                editedBy: {id: analyst.id},
                content: {type: 'doc'},
                reviewIntervalMonths: 1,
                reviewDueAt: null,
                commentsCount: 0,
                canEdit: true,
            });
            await t.as(outsider).post(pages, {title: 'Чужая'}).expect(404);
            const wrong = await t.as(lead).post(pages, {title: ' ', reviewIntervalMonths: 2}).expect(400);
            expect(wrong.body.message).toEqual(expect.arrayContaining(['Укажите название страницы']));
        });

        it('правят автор, владелец, лид и админ; чужую страницу QA не правит и не удаляет', async () => {
            const page = await createPage(analyst, 'Глоссарий');

            const denied = await t.as(qa).patch(`${pages}/${page.id}`, {title: 'Взлом'}).expect(403);
            await t.as(qa).delete(`${pages}/${page.id}`).expect(403);
            expect((await t.as(qa).get(`${pages}/${page.id}`).expect(200)).body.canEdit).toBe(false);

            await t.as(lead).patch(`${pages}/${page.id}`, {ownerId: qa.id}).expect(200);
            const byOwner = await t.as(qa).patch(`${pages}/${page.id}`, {title: 'Глоссарий биллинга ЖКХ', reviewIntervalMonths: 3}).expect(200);
            await t.as(analyst).patch(`${pages}/${page.id}`, {reviewIntervalMonths: null}).expect(200);
            const notMember = await t.as(admin).patch(`${pages}/${page.id}`, {ownerId: outsider.id}).expect(400);

            expect(denied.body.message).toBe('Править страницу могут её автор, владелец, лид проекта и администратор');
            expect(byOwner.body).toMatchObject({title: 'Глоссарий биллинга ЖКХ', owner: {id: qa.id}, editedBy: {id: qa.id}, reviewIntervalMonths: 3});
            expect(notMember.body.message).toBe('Владельцем может быть только участник проекта');
            await t.as(admin).delete(`${pages}/${page.id}`).expect(204);
            await t.as(qa).get(`${pages}/${page.id}`).expect(404);
        });

        it('переносит любой участник — в раздел и на место среди соседей', async () => {
            const section = await createSection(lead, 'Фичи');
            const first = await createPage(lead, 'Первая', section.id);
            const second = await createPage(lead, 'Вторая', section.id);
            const loose = await createPage(lead, 'В корне');

            await t.as(analyst).post(`${pages}/${loose.id}/move`, {sectionId: section.id, position: 1}).expect(204);
            await t.as(analyst).post(`${pages}/${second.id}/move`, {sectionId: section.id, position: 0}).expect(204);
            await t.as(analyst).post(`${pages}/${first.id}/move`, {sectionId: 999, position: 0}).expect(404);

            const listed = (await t.as(qa).get(pages)).body;
            expect(listed.map((page: {title: string; sectionId: number}) => [page.title, page.sectionId]))
                .toEqual([['Вторая', section.id], ['Первая', section.id], ['В корне', section.id]]);
        });

        it('поиск — по названию и тексту без учёта регистра; превью — начало текста', async () => {
            const formats = await createPage(lead, 'Импорт реестров');
            await createPage(lead, 'Пени и мораторий');
            await publish(formats.id);

            const byText = (await t.as(qa).get(`${pages}?search=cp866`).expect(200)).body;
            const byTitle = (await t.as(qa).get(`${pages}?search=${encodeURIComponent('ПЕНИ')}`)).body;
            const special = (await t.as(qa).get(`${pages}?search=${encodeURIComponent('%')}`)).body;

            expect(byText).toMatchObject([{id: formats.id, status: 'actual', excerpt: 'Форматы и кодировки Реестры приходят в CP866 и UTF-8.'}]);
            expect(byTitle.map((page: {title: string}) => page.title)).toEqual(['Пени и мораторий']);
            expect(special).toEqual([]);
        });

        it('закрепляют только лид и админ', async () => {
            const page = await createPage(qa, 'Онбординг');

            const denied = await t.as(qa).post(`${pages}/${page.id}/pin`).expect(403);
            const pinned = await t.as(lead).post(`${pages}/${page.id}/pin`).expect(200);
            const unpinned = await t.as(admin).delete(`${pages}/${page.id}/pin`).expect(200);

            expect(denied.body.message).toBe('Закреплять страницы могут только лид проекта и администратор');
            expect(pinned.body.pinnedAt).not.toBeNull();
            expect(unpinned.body.pinnedAt).toBeNull();
        });
    });

    describe('актуальность', () => {
        it('срок перепроверки прошёл — «пора проверить»; владелец подтверждает — снова актуально', async () => {
            const page = await createPage(qa, 'Доступы', null, {reviewIntervalMonths: 3});
            await publish(page.id, {publishedAt: new Date(Date.now() - 100 * 24 * 3600 * 1000)});

            const due = (await t.as(analyst).get(`${pages}/${page.id}`)).body;
            await t.as(analyst).post(`${pages}/${page.id}/review`).expect(403);
            const confirmed = (await t.as(qa).post(`${pages}/${page.id}/review`).expect(200)).body;

            expect(due).toMatchObject({status: 'review'});
            expect(new Date(due.reviewDueAt).getTime()).toBeLessThan(Date.now());
            expect(confirmed).toMatchObject({status: 'actual'});
            expect(new Date(confirmed.reviewDueAt).getTime()).toBeGreaterThan(Date.now() + 80 * 24 * 3600 * 1000);
        });

        it('устаревшей отмечает любой участник с причиной; черновик не отметить; подтверждение снимает отметку', async () => {
            const draft = await createPage(qa, 'Черновик');
            const page = await createPage(qa, 'Тестовые данные billing_seed_v3');
            await publish(page.id);

            const onDraft = await t.as(analyst).post(`${pages}/${draft.id}/outdated`, {reason: 'старое'}).expect(400);
            await t.as(analyst).post(`${pages}/${page.id}/outdated`, {reason: ''}).expect(400);
            const outdated = (await t.as(analyst).post(`${pages}/${page.id}/outdated`, {reason: 'после релиза 4.8 набор пересобрали'}).expect(200)).body;
            const tree = (await t.as(lead).get(pages)).body;
            const fixed = (await t.as(lead).post(`${pages}/${page.id}/review`).expect(200)).body;

            expect(onDraft.body.message).toBe('Черновик ещё не опубликован — отмечать устаревшим нечего');
            expect(outdated).toMatchObject({status: 'outdated', outdatedReason: 'после релиза 4.8 набор пересобрали', outdatedBy: {id: analyst.id}});
            expect(tree.find((item: {id: number}) => item.id === page.id)).toMatchObject({status: 'outdated', outdatedReason: 'после релиза 4.8 набор пересобрали'});
            expect(fixed).toMatchObject({status: 'actual', outdatedReason: null, outdatedBy: null});
        });
    });

    describe('комментарии', () => {
        it('пишут все участники, правят своё, чужое удаляет лид; счётчик на странице', async () => {
            const page = await createPage(qa, 'Ревью сценариев');
            const comment = (await t.as(analyst).post(`${pages}/${page.id}/comments`, {body: 'А где чек-лист?'}).expect(201)).body;

            await t.as(qa).patch(`${pages}/${page.id}/comments/${comment.id}`, {body: 'чужое'}).expect(403);
            await t.as(qa).delete(`${pages}/${page.id}/comments/${comment.id}`).expect(403);
            const edited = (await t.as(analyst).patch(`${pages}/${page.id}/comments/${comment.id}`, {body: 'Где чек-лист ревью?'}).expect(200)).body;
            expect((await t.as(qa).get(`${pages}/${page.id}`)).body.commentsCount).toBe(1);
            await t.as(outsider).get(`${pages}/${page.id}/comments`).expect(404);
            await t.as(lead).delete(`${pages}/${page.id}/comments/${comment.id}`).expect(204);

            expect(edited).toMatchObject({body: 'Где чек-лист ревью?', author: {id: analyst.id}, edited: true});
            expect((await t.as(qa).get(`${pages}/${page.id}/comments`)).body).toEqual([]);
        });
    });
});
