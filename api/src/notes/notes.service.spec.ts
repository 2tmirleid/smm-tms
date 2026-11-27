import {describe, it, expect, vi} from "vitest";
import {NotesService} from "./notes.service.js";
import {ProjectAccess} from "../projects/project.access.js";
import {ProjectRole} from "../entities/project.member.entity.js";
import {UserRole} from "../entities/user.entity.js";

// In-memory repositories exercise the real project access checks without a database or application secrets.
function fixture(role = ProjectRole.Qa) {
    const rows = [
        {
            id: 1,
            projectId: 10,
            userId: 1,
            title: "Private",
            revision: 0,
            trashed: false,
        },
        {id: 2, projectId: 20, userId: 1, title: "Other project", revision: 0},
    ];
    const matches = (row: any, where: any) =>
        Object.entries(where).every(([key, value]) => row[key] === value);
    const repository = {
        find: vi.fn(async ({where}: any) =>
            rows.filter((row) => matches(row, where)),
        ),
        findOneBy: vi.fn(
            async (where: any) =>
                rows.find((row) => matches(row, where)) ?? null,
        ),
        update: vi.fn(async (where: any, values: any) => {
            const row = rows.find((row) => matches(row, where));
            if (row) Object.assign(row, values);
            return {affected: row ? 1 : 0};
        }),
        delete: vi.fn(),
    };
    const projectRepository = {
        findOne: vi.fn(async ({where}: any) => ({
            id: where.key === "A" ? 10 : 20,
            archivedAt: null,
            members: [
                {userId: 1, role},
                {userId: 2, role: ProjectRole.Lead},
            ],
        })),
    };
    const access = new ProjectAccess(projectRepository as any);
    return {
        service: new NotesService(repository as any, access, {} as any, {} as any),
        repository,
    };
}
const owner = {id: 1, role: UserRole.User};

describe("Notes privacy", () => {
    for (const user of [
        {id: 2, role: UserRole.User},
        {id: 3, role: UserRole.Admin},
    ]) {
        it(`does not expose another user's notes to ${user.role} ${user.id}`, async () => {
            const {service, repository} = fixture();
            expect(await service.list("A", user)).toEqual([]);
            await expect(service.get("A", user, 1)).rejects.toThrow(
                "Заметка не найдена",
            );
            await expect(
                service.save("A", user, 1, {title: "stolen", revision: 0}),
            ).rejects.toThrow();
            await expect(service.remove("A", user, 1)).rejects.toThrow();
            expect(repository.update).not.toHaveBeenCalled();
            expect(repository.delete).not.toHaveBeenCalled();
        });
    }
    it("isolates projects even for the same owner", async () => {
        const {service} = fixture();
        expect((await service.list("A", owner)).map((n) => n.id)).toEqual([1]);
        await expect(service.get("B", owner, 1)).rejects.toThrow();
        await expect(
            service.save("B", owner, 1, {revision: 0}),
        ).rejects.toThrow();
    });
    it("denies wiki-only members reads and writes", async () => {
        const {service} = fixture(ProjectRole.Member);
        await expect(service.list("A", owner)).rejects.toThrow(
            "Участнику проекта доступна только вики",
        );
        await expect(service.get("A", owner, 1)).rejects.toThrow();
        await expect(
            service.create("A", owner, {title: "Forbidden"}),
        ).rejects.toThrow();
        await expect(
            service.save("A", owner, 1, {revision: 0}),
        ).rejects.toThrow();
        await expect(service.remove("A", owner, 1)).rejects.toThrow();
        await expect(service.listFolders("A", owner)).rejects.toThrow();
        await expect(
            service.createFolder("A", owner, "Forbidden"),
        ).rejects.toThrow();
    });
    it("rejects stale autosaves and permits owner edits", async () => {
        const {service} = fixture();
        const saved = await service.save("A", owner, 1, {
            title: "Updated",
            revision: 0,
        });
        expect(saved.title).toBe("Updated");
        expect(saved.revision).toBe(1);
        await expect(
            service.save("A", owner, 1, {revision: 0}),
        ).rejects.toThrow();
    });
});

