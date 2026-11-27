import {TestApp} from "./utils/test.app.js";
import {ProjectRole} from "../src/entities/project.member.entity.js";
import {UserRole} from "../src/entities/user.entity.js";

describe("Private Notes API", () => {
    let t: TestApp;
    beforeAll(async () => {
        t = await TestApp.create();
    });
    afterAll(async () => {
        await t?.close();
    });

    it("isolates notes and folders across users, admins, projects and wiki-only members", async () => {
        await t.reset();
        const owner = await t.createUser();
        const lead = await t.createUser();
        const admin = await t.createUser({role: UserRole.Admin});
        const member = await t.createUser();
        const project = await t.createProject(lead, {
            key: "NOTE",
            name: "Notes test",
        });
        const other = await t.createProject(lead, {
            key: "OTHER",
            name: "Other test",
        });
        await t.addMember(project, owner, ProjectRole.Qa);
        await t.addMember(other, owner, ProjectRole.Qa);
        await t.addMember(project, member, ProjectRole.Member);
        const base = "/projects/NOTE/notes";
        const note = (
            await t.as(owner).post(base, {title: "Private"}).expect(201)
        ).body;
        const folder = (
            await t
                .as(owner)
                .post(`${base}/folders`, {name: "Private folder"})
                .expect(201)
        ).body;
        for (const user of [lead, admin]) {
            expect((await t.as(user).get(base).expect(200)).body).toEqual([]);
            expect(
                (await t.as(user).get(`${base}/folders`).expect(200)).body,
            ).toEqual([]);
            await t.as(user).get(`${base}/${note.id}`).expect(404);
            await t
                .as(user)
                .patch(`${base}/${note.id}`, {revision: 0, title: "Stolen"})
                .expect(404);
            await t.as(user).delete(`${base}/${note.id}`).expect(404);
            await t
                .as(user)
                .patch(`${base}/folders/${folder.id}`, {name: "Stolen"})
                .expect(404);
            await t.as(user).delete(`${base}/folders/${folder.id}`).expect(404);
        }
        await t.as(owner).get(`/projects/OTHER/notes/${note.id}`).expect(404);
        await t.as(member).get(base).expect(403);
        await t.as(member).post(base, {title: "Forbidden"}).expect(403);
        await t.as(member).get(`${base}/folders`).expect(403);
        await t
            .as(owner)
            .patch(`${base}/${note.id}`, {revision: 0, trashed: true})
            .expect(200);
        await t
            .as(owner)
            .patch(`${base}/${note.id}`, {revision: 0, title: "Stale"})
            .expect(409);
        await t.as(owner).delete(`${base}/${note.id}`).expect(200);
        await t.as(owner).get(`${base}/${note.id}`).expect(404);
    });
});
