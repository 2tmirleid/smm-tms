import {ForbiddenException, Injectable, NotFoundException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {Repository} from "typeorm";
import type {AuthUser} from "../auth/auth.types.js";
import {DefectCommentEntity} from "../entities/defect.comment.entity.js";
import {DefectEntity} from "../entities/defect.entity.js";
import {PROJECT_ROLES, ProjectRole} from "../entities/project.member.entity.js";
import {NotificationType} from "../entities/notification.entity.js";
import {defectSubject, NotificationEvents} from "../notifications/notification.events.js";
import {hasRole, ProjectAccess} from "../projects/project.access.js";
import {DefectService} from "./defect.service.js";


/** Комментарии к дефекту: пишут все участники, правят своё, удаляют своё (лид и админ — любое) — как обсуждение сценария */
@Injectable()
export class DefectCommentService {
    constructor(
        @InjectRepository(DefectCommentEntity) private readonly comments: Repository<DefectCommentEntity>,
        private readonly access: ProjectAccess,
        private readonly defects: DefectService,
        private readonly events: NotificationEvents,
    ) {}

    async list(key: string, user: AuthUser, number: number): Promise<DefectCommentEntity[]> {
        const defect = await this.defects.defect(await this.access.getViewable(key, user), number);
        return this.comments.find({where: {defectId: defect.id}, relations: {author: true}, order: {createdAt: 'ASC', id: 'ASC'}});
    }

    async create(key: string, user: AuthUser, number: number, body: string): Promise<DefectCommentEntity> {
        const project = await this.commentable(key, user);
        const defect = await this.defects.defect(project, number);
        const saved = await this.comments.save(this.comments.create({defectId: defect.id, authorId: user.id, body}));
        await this.events.commented(project, {
            subject: defectSubject(defect),
            type: NotificationType.DefectComment,
            data: {number: defect.number, title: defect.title},
            participants: [defect.createdById],
        }, body, user.id);
        return this.reload(saved.id);
    }

    async update(key: string, user: AuthUser, number: number, id: number, body: string): Promise<DefectCommentEntity> {
        const comment = await this.get(await this.defects.defect(await this.commentable(key, user), number), id);
        if (comment.authorId !== user.id) throw new ForbiddenException('Изменить можно только свой комментарий');
        comment.body = body;
        await this.comments.save(comment);
        return this.reload(id);
    }

    async remove(key: string, user: AuthUser, number: number, id: number): Promise<void> {
        const project = await this.commentable(key, user);
        const comment = await this.get(await this.defects.defect(project, number), id);
        if (comment.authorId !== user.id && !hasRole(project, user, [ProjectRole.Lead])) {
            throw new ForbiddenException('Чужие комментарии удаляют только лид проекта и администратор');
        }
        await this.comments.delete(comment.id);
    }

    private commentable(key: string, user: AuthUser) {
        return this.access.getWritable(key, user, PROJECT_ROLES, 'Комментировать могут только участники проекта');
    }

    private async get(defect: DefectEntity, id: number): Promise<DefectCommentEntity> {
        const comment = await this.comments.findOneBy({defectId: defect.id, id});
        if (!comment) throw new NotFoundException('Комментарий не найден');
        return comment;
    }

    private reload(id: number): Promise<DefectCommentEntity> {
        return this.comments.findOneOrFail({where: {id}, relations: {author: true}});
    }
}
