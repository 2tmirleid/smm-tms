import {isDeepStrictEqual} from "node:util";
import {Injectable, NotFoundException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {DataSource, Repository} from "typeorm";
import {AttachmentStore} from "../attachments/attachment.store.js";
import type {AttachmentWithUrl, UploadedAttachment} from "../attachments/attachment.store.js";
import type {AuthUser} from "../auth/auth.types.js";
import {WikiPageEntity} from "../entities/wiki.page.entity.js";
import {WikiPageVersionEntity} from "../entities/wiki.page.version.entity.js";
import {normalizeTags} from "../utils/content.js";
import {nextPosition} from "../utils/ordering.js";
import {PublishWikiPageDto, SaveWikiDraftDto} from "./dto/wiki.editor.dto.js";
import {linkedPageIdsOf, textOf, withoutRemovedEmbeds} from "./wiki.content.js";
import {WikiAccess} from "./wiki.access.js";
import {NotificationEvents} from "../notifications/notification.events.js";
import {WikiPageService} from "./wiki.page.service.js";
import type {WikiPageDetails} from "./wiki.page.service.js";
import {siblingsOf} from "./wiki.section.service.js";

/**
 * Редактор страницы вики (макет N3): автосохранение черновика, публикация с записью в историю версий,
 * картинки и файлы во вложениях. Править может автор, владелец, лид и админ
 */
@Injectable()
export class WikiEditorService {
    constructor(
        @InjectRepository(WikiPageEntity) private readonly pages: Repository<WikiPageEntity>,
        @InjectRepository(WikiPageVersionEntity) private readonly versions: Repository<WikiPageVersionEntity>,
        private readonly dataSource: DataSource,
        private readonly access: WikiAccess,
        private readonly pageService: WikiPageService,
        private readonly store: AttachmentStore,
        private readonly events: NotificationEvents,
    ) {}

    /** Черновик один на страницу: кто правит последним, того правка и лежит */
    async saveDraft(key: string, user: AuthUser, id: number, dto: SaveWikiDraftDto): Promise<Date> {
        await this.access.editablePage(key, user, id);
        const draftSavedAt = new Date();
        await this.pages.update(id, {
            draft: {
                title: dto.title,
                content: withoutRemovedEmbeds(dto.content),
                sectionId: dto.sectionId,
                ownerId: dto.ownerId,
                reviewIntervalMonths: dto.reviewIntervalMonths,
                tags: dto.tags,
            },
            draftSavedAt,
            draftById: user.id,
        });
        return draftSavedAt;
    }

    async discardDraft(key: string, user: AuthUser, id: number): Promise<void> {
        await this.access.editablePage(key, user, id);
        await this.pages.update(id, {draft: null, draftSavedAt: null, draftById: null});
    }

    /**
     * Публикация: новые название и текст становятся версией страницы (если что-то изменилось), параметры применяются,
     * черновик очищается. Опубликовать — значит проверить: срок перепроверки отсчитывается заново, отметка «устарело» снимается
     */
    async publish(key: string, user: AuthUser, id: number, dto: PublishWikiPageDto): Promise<WikiPageDetails> {
        const {project, page} = await this.access.editablePage(key, user, id);
        if (dto.sectionId !== null) await this.access.section(project, dto.sectionId);
        this.access.assertOwner(project, page, dto.ownerId);
        const textChanged = page.version === 0 || dto.title !== page.title || !isDeepStrictEqual(withoutRemovedEmbeds(dto.content), withoutRemovedEmbeds(page.content));

        await this.dataSource.transaction(async (manager) => {
            const now = new Date();
            const values: Partial<WikiPageEntity> = {
                ownerId: dto.ownerId,
                reviewIntervalMonths: dto.reviewIntervalMonths,
                tags: normalizeTags(dto.tags),
                publishedAt: page.publishedAt ?? now,
                reviewedAt: now,
                outdatedAt: null,
                outdatedReason: null,
                outdatedById: null,
                draft: null,
                draftSavedAt: null,
                draftById: null,
            };
            if (textChanged) {
                const version = page.version + 1;
                const changeNote = dto.changeNote || null;
                await manager.insert(WikiPageVersionEntity, {pageId: id, version, title: dto.title, content: withoutRemovedEmbeds(dto.content), changeNote, authorId: user.id});
                Object.assign(values, {
                    version,
                    title: dto.title,
                    content: withoutRemovedEmbeds(dto.content),
                    contentText: textOf(withoutRemovedEmbeds(dto.content)),
                    linkedPageIds: linkedPageIdsOf(dto.content, project.key, id),
                    changeNote,
                    editedAt: now,
                    editedById: user.id,
                });
            }
            // В другом разделе — в конец его страниц
            if (dto.sectionId !== page.sectionId) {
                values.sectionId = dto.sectionId;
                values.position = await nextPosition(manager, WikiPageEntity, ...siblingsOf(project.id, dto.sectionId, 'sectionId'));
            }
            await manager.update(WikiPageEntity, id, values);
        });
        if (textChanged) await this.events.pagePublished(project, (await this.pages.findOneBy({id}))!, dto.notifyWatchers ?? true, user.id);
        return this.pageService.detailsOf(project, user, id);
    }

    /** От новых к старым */
    async versionList(key: string, user: AuthUser, id: number): Promise<WikiPageVersionEntity[]> {
        const page = await this.access.page(await this.access.forView(key, user), id);
        return this.versions.find({where: {pageId: page.id}, relations: {author: true}, order: {version: 'DESC'}});
    }

    async version(key: string, user: AuthUser, id: number, version: number): Promise<WikiPageVersionEntity> {
        const page = await this.access.page(await this.access.forView(key, user), id);
        const found = await this.versions.findOne({where: {pageId: page.id, version}, relations: {author: true}});
        if (!found) throw new NotFoundException('Версия не найдена');
        return found;
    }

    uploadAttachment(key: string, user: AuthUser, id: number, file: UploadedAttachment | undefined): Promise<AttachmentWithUrl> {
        return this.store.save(file, user.id, async () => ({wikiPageId: (await this.access.editablePage(key, user, id)).page.id}));
    }

    async removeAttachment(key: string, user: AuthUser, id: number, attachmentId: number): Promise<void> {
        const {page} = await this.access.editablePage(key, user, id);
        await this.store.remove({id: attachmentId, wikiPageId: page.id});
    }
}
