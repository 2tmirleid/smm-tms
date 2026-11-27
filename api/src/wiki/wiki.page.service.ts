import {BadRequestException, Injectable} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {ArrayContains, Brackets, DataSource, IsNull, Repository} from "typeorm";
import {AttachmentStore} from "../attachments/attachment.store.js";
import type {AttachmentWithUrl} from "../attachments/attachment.store.js";
import {AttachmentEntity} from "../entities/attachment.entity.js";
import type {AuthUser} from "../auth/auth.types.js";
import {ProjectEntity} from "../entities/project.entity.js";
import {WikiCommentEntity} from "../entities/wiki.comment.entity.js";
import {WikiPageEntity} from "../entities/wiki.page.entity.js";
import {insertAt, nextPosition, savePositions} from "../utils/ordering.js";
import {WikiMoveDto} from "./dto/wiki.section.dto.js";
import {CreateWikiPageDto, UpdateWikiPageDto} from "./dto/wiki.page.dto.js";
import {EMPTY_DOC, textOf} from "./wiki.content.js";
import {WikiAccess} from "./wiki.access.js";
import {NotificationEvents} from "../notifications/notification.events.js";
import {NotificationService} from "../notifications/notification.service.js";
import {SubjectKind} from "../entities/notification.entity.js";
import {siblingsOf} from "./wiki.section.service.js";
import {WikiTemplateService} from "./wiki.template.service.js";

export interface WikiPageDetails {
    page: WikiPageEntity;
    commentsCount: number;
    canEdit: boolean;
    /** Вложения и картинки из текста — со ссылками на скачивание */
    attachments: AttachmentWithUrl[];
    /** Страницы, которые ссылаются на эту */
    backlinks: Pick<WikiPageEntity, 'id' | 'title'>[];
}

const DETAILS_RELATIONS = {owner: true, editedBy: true, createdBy: true, outdatedBy: true, draftBy: true} as const;

/** Страницы вики: дерево, параметры, перенос, закрепление и отметки актуальности. Текст и публикация — WikiEditorService */
@Injectable()
export class WikiPageService {
    constructor(
        @InjectRepository(WikiPageEntity) private readonly pages: Repository<WikiPageEntity>,
        @InjectRepository(WikiCommentEntity) private readonly comments: Repository<WikiCommentEntity>,
        @InjectRepository(AttachmentEntity) private readonly attachments: Repository<AttachmentEntity>,
        private readonly dataSource: DataSource,
        private readonly access: WikiAccess,
        private readonly store: AttachmentStore,
        private readonly templates: WikiTemplateService,
        private readonly events: NotificationEvents,
        private readonly notifications: NotificationService,
    ) {}

    /** search — по названию и тексту, без учёта регистра */
    async list(key: string, user: AuthUser, search?: string): Promise<WikiPageEntity[]> {
        const project = await this.access.forView(key, user);
        const query = this.pages.createQueryBuilder('page')
            .leftJoinAndSelect('page.owner', 'owner')
            .leftJoinAndSelect('page.editedBy', 'editedBy')
            .where('page.projectId = :projectId', {projectId: project.id})
            .orderBy('page.position', 'ASC')
            .addOrderBy('page.id', 'ASC');
        const text = search?.trim();
        if (text) {
            const pattern = `%${text.replace(/[\\%_]/g, '\\$&')}%`;
            query.andWhere(new Brackets((where) => where
                .where('page.title ILIKE :pattern', {pattern})
                .orWhere('page.contentText ILIKE :pattern', {pattern})));
        }
        return query.getMany();
    }

    async details(key: string, user: AuthUser, id: number): Promise<WikiPageDetails> {
        const project = await this.access.forView(key, user);
        return this.detailsOf(project, user, (await this.access.page(project, id)).id);
    }

    /** Новая страница — черновик; по шаблону — с его текстом и картинками */
    async create(key: string, user: AuthUser, dto: CreateWikiPageDto): Promise<WikiPageDetails> {
        const project = await this.access.forWrite(key, user);
        const sectionId = dto.sectionId ?? null;
        if (sectionId !== null) await this.access.section(project, sectionId);
        const template = dto.templateId ? await this.templates.template(project, dto.templateId) : null;

        const position = await nextPosition(this.dataSource.manager, WikiPageEntity, ...siblingsOf(project.id, sectionId, 'sectionId'));
        const page = await this.pages.save(this.pages.create({
            projectId: project.id,
            sectionId,
            title: dto.title,
            content: EMPTY_DOC,
            contentText: '',
            position,
            ownerId: user.id,
            createdById: user.id,
            editedById: user.id,
            reviewIntervalMonths: dto.reviewIntervalMonths ?? null,
        }));
        if (template) {
            const content = await this.templates.contentForPage(template, page.id, user.id);
            await this.pages.update(page.id, {content, contentText: textOf(content)});
        }
        await this.events.pageCreated(page, user.id);
        return this.detailsOf(project, user, page.id);
    }

    async update(key: string, user: AuthUser, id: number, dto: UpdateWikiPageDto): Promise<WikiPageDetails> {
        const {project, page} = await this.access.editablePage(key, user, id);
        if (dto.ownerId !== undefined) this.access.assertOwner(project, page, dto.ownerId);
        if (dto.title !== undefined && dto.title !== page.title) {
            page.title = dto.title;
            page.editedById = user.id;
            page.editedAt = new Date();
        }
        if (dto.reviewIntervalMonths !== undefined) page.reviewIntervalMonths = dto.reviewIntervalMonths;
        if (dto.ownerId !== undefined) page.ownerId = dto.ownerId;
        await this.pages.save(page);
        return this.detailsOf(project, user, id);
    }

    /** Перенос — часть структуры, как разделы: доступен любому участнику */
    async move(key: string, user: AuthUser, id: number, dto: WikiMoveDto): Promise<void> {
        const project = await this.access.forWrite(key, user);
        const page = await this.access.page(project, id);
        const sectionId = dto.sectionId ?? null;
        if (sectionId !== null) await this.access.section(project, sectionId);

        await this.dataSource.transaction(async (manager) => {
            if (page.sectionId !== sectionId) await manager.update(WikiPageEntity, id, {sectionId});
            const siblings = await manager.find(WikiPageEntity, {
                where: {projectId: project.id, sectionId: sectionId ?? IsNull()},
                order: {position: 'ASC', id: 'ASC'},
                select: {id: true},
            });
            await savePositions(manager, WikiPageEntity, insertAt(siblings.map((sibling) => sibling.id), id, dto.position));
        });
    }

    async setPinned(key: string, user: AuthUser, id: number, pinned: boolean): Promise<WikiPageDetails> {
        const project = await this.access.forPin(key, user);
        const page = await this.access.page(project, id);
        if (pinned !== (page.pinnedAt !== null)) await this.pages.update(id, {pinnedAt: pinned ? new Date() : null});
        return this.detailsOf(project, user, id);
    }

    /** Заметить, что страница врёт, может любой участник — исправит её владелец */
    async markOutdated(key: string, user: AuthUser, id: number, reason: string): Promise<WikiPageDetails> {
        const project = await this.access.forWrite(key, user);
        const page = await this.access.page(project, id);
        if (!page.publishedAt) throw new BadRequestException('Черновик ещё не опубликован — отмечать устаревшим нечего');
        await this.pages.update(id, {outdatedAt: new Date(), outdatedReason: reason, outdatedById: user.id});
        await this.events.pageOutdated(project, Object.assign(page, {outdatedReason: reason}), user.id);
        return this.detailsOf(project, user, id);
    }

    /** «Страница актуальна»: снимает отметку «устарело» и отсчитывает срок перепроверки заново */
    async confirmActual(key: string, user: AuthUser, id: number): Promise<WikiPageDetails> {
        const {project, page} = await this.access.editablePage(key, user, id);
        if (!page.publishedAt) throw new BadRequestException('Черновик ещё не опубликован — подтверждать нечего');
        await this.pages.update(id, {reviewedAt: new Date(), outdatedAt: null, outdatedReason: null, outdatedById: null});
        return this.detailsOf(project, user, id);
    }

    /** Строки уходят каскадом, файлы вложений — с диска */
    async remove(key: string, user: AuthUser, id: number): Promise<void> {
        const {page} = await this.access.editablePage(key, user, id);
        const files = await this.attachments.find({where: {wikiPageId: page.id}, select: {storageName: true}});
        await this.pages.delete(page.id);
        await this.store.removeFiles(files.map((file) => file.storageName));
        await this.notifications.forget(SubjectKind.WikiPage, [page.id]);
    }

    async detailsOf(project: ProjectEntity, user: AuthUser, id: number): Promise<WikiPageDetails> {
        const [page, commentsCount, attachments, backlinks] = await Promise.all([
            this.pages.findOneOrFail({where: {id}, relations: DETAILS_RELATIONS}),
            this.comments.countBy({pageId: id}),
            this.store.list({wikiPageId: id}),
            this.pages.find({
                where: {projectId: project.id, linkedPageIds: ArrayContains([id])},
                select: {id: true, title: true},
                order: {title: 'ASC'},
            }),
        ]);
        return {page, commentsCount, canEdit: this.access.canEdit(project, user, page) && project.archivedAt === null, attachments, backlinks};
    }
}

