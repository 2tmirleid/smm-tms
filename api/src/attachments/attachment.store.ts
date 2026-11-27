import {basename} from "node:path";
import {BadRequestException, Injectable, NotFoundException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {FindOptionsWhere, Repository} from "typeorm";
import {AttachmentEntity} from "../entities/attachment.entity.js";
import {AttachmentLinks} from "./attachment.links.js";
import {AttachmentStorage} from "./attachment.storage.js";

/** Файл, который multer уже записал на диск (см. ATTACHMENT_UPLOAD) */
export type UploadedAttachment = Pick<Express.Multer.File, 'filename' | 'originalname' | 'mimetype' | 'size'>;

/** Чьё вложение: сценария, результата сценария в прогоне (stepIndex — к какому шагу, null — ко всему результату), дефекта, страницы или шаблона вики */
export type AttachmentOwner = {scenarioId: number} | {runItemId: number; stepIndex: number | null} | {defectId: number} | {wikiPageId: number}
    | {wikiTemplateId: number} | {noteId: number} | {taskId: number};

export interface AttachmentWithUrl {
    attachment: AttachmentEntity;
    url: string;
}

/**
 * Записи о вложениях и их файлы на диске — без прав: доступ к владельцу проверяет вызывающий
 * (вложения сценариев — AttachmentService, результатов прогона — TestRunService)
 */
@Injectable()
export class AttachmentStore {
    constructor(
        @InjectRepository(AttachmentEntity) private readonly attachments: Repository<AttachmentEntity>,
        private readonly storage: AttachmentStorage,
        private readonly links: AttachmentLinks,
    ) {}

    /** Вложения в порядке загрузки, со ссылками на скачивание */
    async list(where: FindOptionsWhere<AttachmentEntity>): Promise<AttachmentWithUrl[]> {
        const attachments = await this.attachments.find({where, relations: {uploadedBy: true}, order: {createdAt: 'ASC', id: 'ASC'}});
        return Promise.all(attachments.map((attachment) => this.withUrl(attachment)));
    }

    /**
     * Сохраняет загруженный файл за владельцем. ownerOf проверяет права и находит владельца; файл уже на диске,
     * поэтому если проверка или запись не удались, убираем его, чтобы не оставлять сирот
     */
    async save(file: UploadedAttachment | undefined, uploadedById: number, ownerOf: () => Promise<AttachmentOwner>): Promise<AttachmentWithUrl> {
        if (!file) throw new BadRequestException('Выберите файл');
        try {
            const saved = await this.attachments.save(this.attachments.create({
                ...await ownerOf(),
                fileName: basename(file.originalname).slice(-255) || 'file',
                mimeType: file.mimetype || 'application/octet-stream',
                size: file.size,
                storageName: file.filename,
                uploadedById,
            }));
            return this.withUrl(await this.attachments.findOneOrFail({where: {id: saved.id}, relations: {uploadedBy: true}}));
        } catch (error) {
            await this.storage.remove([file.filename]);
            throw error;
        }
    }

    /** Копия вложения другому владельцу — с копией файла: удаление одного не трогает другое */
    async copy(source: AttachmentEntity, owner: AttachmentOwner, uploadedById: number): Promise<AttachmentEntity> {
        const storageName = await this.storage.copy(source.storageName);
        return this.attachments.save(this.attachments.create({
            ...owner,
            fileName: source.fileName,
            mimeType: source.mimeType,
            size: source.size,
            storageName,
            uploadedById,
        }));
    }

    async remove(where: FindOptionsWhere<AttachmentEntity>): Promise<void> {
        const attachment = await this.attachments.findOneBy(where);
        if (!attachment) throw new NotFoundException('Вложение не найдено');

        await this.attachments.delete(attachment.id);
        await this.storage.remove([attachment.storageName]);
    }

    /** Вложение и путь к файлу по подписанной ссылке; права проверены, когда ссылку выдавали */
    async resolveLink(token: string): Promise<{attachment: AttachmentEntity; path: string}> {
        const id = await this.links.verify(token);
        const attachment = id === null ? null : await this.attachments.findOneBy({id});
        if (!attachment || !(await this.storage.exists(attachment.storageName))) {
            throw new NotFoundException('Файл не найден или ссылка устарела — обновите страницу');
        }
        return {attachment, path: this.storage.pathOf(attachment.storageName)};
    }

    /** Убрать с диска файлы удалённых владельцев: строки вложений удаляет каскад */
    removeFiles(storageNames: string[]): Promise<void> {
        return this.storage.remove(storageNames);
    }

    private async withUrl(attachment: AttachmentEntity): Promise<AttachmentWithUrl> {
        return {attachment, url: await this.links.urlFor(attachment.id)};
    }
}
