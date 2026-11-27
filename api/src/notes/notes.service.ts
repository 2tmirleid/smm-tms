import {withoutRemovedEmbeds} from "../wiki/wiki.content.js";
import {AttachmentStore, type UploadedAttachment} from "../attachments/attachment.store.js";
import {AttachmentDto} from "../attachments/attachment.dto.js";
import {NoteFolderEntity} from "../entities/note.folder.entity.js";
import {Injectable, NotFoundException, ConflictException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {Repository} from "typeorm";
import {NoteEntity} from "../entities/note.entity.js";
import {ProjectAccess} from "../projects/project.access.js";
import {PROJECT_ROLES} from "../entities/project.member.entity.js";
import type {AuthUser} from "../auth/auth.types.js";
import {SaveNoteDto} from "./notes.dto.js";
@Injectable()
export class NotesService {
    constructor(
        @InjectRepository(NoteEntity)
        private readonly notes: Repository<NoteEntity>,
        private readonly projects: ProjectAccess,
        private readonly attachments: AttachmentStore,
        @InjectRepository(NoteFolderEntity)
        private readonly folders: Repository<NoteFolderEntity>,
    ) {}
    async scope(key: string, user: AuthUser, write = false) {
        const project = write
            ? await this.projects.getWritable(
                  key,
                  user,
                  PROJECT_ROLES,
                  "Нет доступа",
              )
            : await this.projects.getViewable(key, user);
        return {projectId: project.id, userId: user.id};
    }
    async listAttachments(key: string, user: AuthUser, id: number) {
        await this.get(key, user, id);
        return (await this.attachments.list({noteId: id})).map((item) => AttachmentDto.from(item));
    }
    async uploadAttachment(key: string, user: AuthUser, id: number, file: UploadedAttachment | undefined) {
        return AttachmentDto.from(await this.attachments.save(file, user.id, async () => {
            await this.scope(key, user, true);
            await this.get(key, user, id);
            return {noteId: id};
        }));
    }
    async listFolders(key: string, user: AuthUser) {
        return this.folders.find({
            where: await this.scope(key, user),
            order: {name: "ASC"},
        });
    }
    async createFolder(key: string, user: AuthUser, name: string) {
        return this.folders.save(
            this.folders.create({...(await this.scope(key, user, true)), name}),
        );
    }
    async renameFolder(key: string, user: AuthUser, id: number, name: string) {
        const scope = await this.scope(key, user, true);
        await this.folders.manager.transaction(async (manager) => {
            const folder = await manager.findOneBy(NoteFolderEntity, {
                ...scope,
                id,
            });
            if (!folder) throw new NotFoundException("Папка не найдена");
            await manager.update(
                NoteEntity,
                {...scope, folder: folder.name},
                {folder: name, revision: () => "revision + 1"},
            );
            await manager.update(NoteFolderEntity, {...scope, id}, {name});
        });
    }
    async deleteFolder(key: string, user: AuthUser, id: number) {
        const scope = await this.scope(key, user, true);
        await this.folders.manager.transaction(async (manager) => {
            const folder = await manager.findOneBy(NoteFolderEntity, {
                ...scope,
                id,
            });
            if (!folder) throw new NotFoundException("Папка не найдена");
            await manager.update(
                NoteEntity,
                {...scope, folder: folder.name},
                {folder: null, revision: () => "revision + 1"},
            );
            await manager.delete(NoteFolderEntity, {...scope, id});
        });
    }
    async list(key: string, user: AuthUser) {
        const notes = await this.notes.find({
            where: await this.scope(key, user),
            order: {updatedAt: "DESC"},
        });
        for (const note of notes) note.content = withoutRemovedEmbeds(note.content);
        return notes;
    }
    async get(key: string, user: AuthUser, id: number) {
        const note = await this.notes.findOneBy({
            ...(await this.scope(key, user)),
            id,
        });
        if (!note) throw new NotFoundException("Заметка не найдена");
        note.content = withoutRemovedEmbeds(note.content);
        return note;
    }
    async create(key: string, user: AuthUser, dto: SaveNoteDto) {
        const scope = await this.scope(key, user, true);
        return this.notes.save(
            this.notes.create({
                title: dto.title,
                content: withoutRemovedEmbeds(dto.content),
                folder: dto.folder,
                tags: dto.tags,
                pinned: dto.pinned,
                trashed: dto.trashed,
                ...scope,
                revision: 0,
            }),
        );
    }
    async save(key: string, user: AuthUser, id: number, dto: SaveNoteDto) {
        const scope = await this.scope(key, user, true);
        const note = await this.get(key, user, id);
        if (dto.revision !== note.revision)
            throw new ConflictException("Заметка изменена. Обновите страницу.");
        const {revision, ...values} = dto;
        if (values.content !== undefined) values.content = withoutRemovedEmbeds(values.content);
        const result = await this.notes.update(
            {...scope, id, revision},
            {...values, revision: revision + 1},
        );
        if (!result.affected)
            throw new ConflictException("Заметка изменена. Обновите страницу.");
        return this.get(key, user, id);
    }
    async remove(key: string, user: AuthUser, id: number) {
        const scope = await this.scope(key, user, true);
        const note = await this.get(key, user, id);
        if (!note.trashed)
            throw new ConflictException(
                "Сначала переместите заметку в корзину",
            );
        const files = await this.attachments.list({noteId: id});
        await this.notes.delete({...scope, id});
        await this.attachments.removeFiles(files.map(({attachment}) => attachment.storageName));
    }
}

