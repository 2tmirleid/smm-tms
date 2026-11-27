import {ForbiddenException, Injectable, NotFoundException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {Repository} from "typeorm";
import type {AuthUser} from "../auth/auth.types.js";
import {WikiCommentEntity} from "../entities/wiki.comment.entity.js";
import {WikiPageEntity} from "../entities/wiki.page.entity.js";
import {WikiAccess} from "./wiki.access.js";
import {NotificationEvents, pageSubject} from "../notifications/notification.events.js";
import {NotificationType} from "../entities/notification.entity.js";

/** Комментарии к странице вики: пишут все участники, правят своё, удаляют своё (лид и админ — любое) — как у дефектов */
@Injectable()
export class WikiCommentService {
    constructor(
        @InjectRepository(WikiCommentEntity) private readonly comments: Repository<WikiCommentEntity>,
        private readonly access: WikiAccess,
        private readonly events: NotificationEvents,
    ) {}

    async list(key: string, user: AuthUser, pageId: number): Promise<WikiCommentEntity[]> {
        const page = await this.access.page(await this.access.forView(key, user), pageId);
        return this.comments.find({where: {pageId: page.id}, relations: {author: true}, order: {createdAt: 'ASC', id: 'ASC'}});
    }

    async create(key: string, user: AuthUser, pageId: number, body: string): Promise<WikiCommentEntity> {
        const project = await this.access.forWrite(key, user);
        const page = await this.access.page(project, pageId);
        const saved = await this.comments.save(this.comments.create({pageId: page.id, authorId: user.id, body}));
        await this.events.commented(project, {
            subject: pageSubject(page),
            type: NotificationType.WikiComment,
            data: {pageId: page.id, title: page.title},
            participants: [page.ownerId, page.createdById],
        }, body, user.id);
        return this.reload(saved.id);
    }

    async update(key: string, user: AuthUser, pageId: number, id: number, body: string): Promise<WikiCommentEntity> {
        const comment = await this.get(await this.access.page(await this.access.forWrite(key, user), pageId), id);
        if (comment.authorId !== user.id) throw new ForbiddenException('Изменить можно только свой комментарий');
        comment.body = body;
        await this.comments.save(comment);
        return this.reload(id);
    }

    async remove(key: string, user: AuthUser, pageId: number, id: number): Promise<void> {
        const project = await this.access.forWrite(key, user);
        const comment = await this.get(await this.access.page(project, pageId), id);
        if (comment.authorId !== user.id && !this.access.canModerate(project, user)) {
            throw new ForbiddenException('Чужие комментарии удаляют только лид проекта и администратор');
        }
        await this.comments.delete(comment.id);
    }

    private async get(page: WikiPageEntity, id: number): Promise<WikiCommentEntity> {
        const comment = await this.comments.findOneBy({pageId: page.id, id});
        if (!comment) throw new NotFoundException('Комментарий не найден');
        return comment;
    }

    private reload(id: number): Promise<WikiCommentEntity> {
        return this.comments.findOneOrFail({where: {id}, relations: {author: true}});
    }
}
