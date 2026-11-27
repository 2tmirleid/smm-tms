import {Injectable, NotFoundException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {In, IsNull, LessThan, Repository, SelectQueryBuilder} from "typeorm";
import type {AuthUser} from "../auth/auth.types.js";
import {NotificationEntity, NotificationType, SubjectKind} from "../entities/notification.entity.js";
import {ProjectEntity} from "../entities/project.entity.js";
import {ProjectRole} from "../entities/project.member.entity.js";
import {UserEntity, UserRole} from "../entities/user.entity.js";
import {Subject, WATCHABLE, WatchService} from "./watch.service.js";

/** Вкладки списка: непрочитанные, все, упоминания, «Мне» — что требует самого человека */
export enum NotificationFilter {
    Unread = 'unread',
    All = 'all',
    Mentions = 'mentions',
    Direct = 'direct',
}

export interface NewNotification {
    /** С участниками: получателей сверяем с ними */
    project: ProjectEntity;
    type: NotificationType;
    actorId: number | null;
    subject: Subject;
    data: Record<string, unknown>;
    recipients: readonly (number | null | undefined)[];
    direct?: boolean;
}

export interface NotificationSummary {
    unread: number;
    mentions: number;
    direct: number;
    /** Есть уведомления новее, чем человек последний раз открывал список — красная точка */
    hasNew: boolean;
}

export interface NotificationPage {
    items: NotificationEntity[];
    hasMore: boolean;
}

const PAGE_SIZE = 30;
const MAX_PAGE = 100;

/**
 * Уведомления: запись получателям и их список. Получает только тот, кто видит объект: участник проекта
 * («Участник» с одной вики — только события вики) или админ. О своём действии себе не уведомляем
 */
@Injectable()
export class NotificationService {
    constructor(
        @InjectRepository(NotificationEntity) private readonly notifications: Repository<NotificationEntity>,
        @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
        private readonly watches: WatchService,
    ) {}

    async notify(input: NewNotification): Promise<void> {
        const recipients = await this.audience(input);
        if (!recipients.length) return;
        await this.notifications.save(recipients.map((userId) => this.notifications.create({
            userId,
            projectId: input.project.id,
            type: input.type,
            actorId: input.actorId,
            subjectKind: input.subject.kind,
            subjectId: input.subject.id,
            data: input.data,
            direct: input.direct ?? false,
        })));
    }

    async list(user: AuthUser, filter: NotificationFilter, before?: number, limit = PAGE_SIZE): Promise<NotificationPage> {
        const take = Math.min(Math.max(limit, 1), MAX_PAGE);
        const query = this.scoped(user, filter)
            .leftJoinAndSelect('notification.project', 'project')
            .leftJoinAndSelect('notification.actor', 'actor')
            .orderBy('notification.id', 'DESC')
            .take(take + 1);
        if (before !== undefined) query.andWhere('notification.id < :before', {before});
        const rows = await query.getMany();
        return {items: rows.slice(0, take), hasMore: rows.length > take};
    }

    async summary(user: AuthUser): Promise<NotificationSummary> {
        const unread = (filter: NotificationFilter) => this.scoped(user, filter).andWhere('notification.readAt IS NULL').getCount();
        const [all, mentions, direct, me] = await Promise.all([
            unread(NotificationFilter.Unread),
            unread(NotificationFilter.Mentions),
            unread(NotificationFilter.Direct),
            this.users.findOne({select: {id: true, notificationsSeenAt: true}, where: {id: user.id}}),
        ]);
        const seenAt = me?.notificationsSeenAt ?? null;
        const newer = this.scoped(user, NotificationFilter.Unread);
        if (seenAt) newer.andWhere('notification.createdAt > :seenAt', {seenAt});
        return {unread: all, mentions, direct, hasNew: (await newer.getCount()) > 0};
    }

    /** Открыли список — красная точка гаснет, сами уведомления остаются непрочитанными */
    async markSeen(user: AuthUser): Promise<void> {
        await this.users.update(user.id, {notificationsSeenAt: new Date()});
    }

    async markRead(user: AuthUser, id: number): Promise<void> {
        const result = await this.notifications.update({id, userId: user.id, readAt: IsNull()}, {readAt: new Date()});
        if (!result.affected && !(await this.notifications.existsBy({id, userId: user.id}))) throw new NotFoundException('Уведомление не найдено');
    }

    async markAllRead(user: AuthUser): Promise<void> {
        await this.notifications.update({userId: user.id, readAt: IsNull()}, {readAt: new Date()});
    }

    /** «Отписаться» в меню уведомления: от сценария, дефекта или страницы, о которой оно */
    async unwatch(user: AuthUser, id: number): Promise<void> {
        const notification = await this.notifications.findOneBy({id, userId: user.id});
        if (!notification) throw new NotFoundException('Уведомление не найдено');
        if (!WATCHABLE.includes(notification.subjectKind)) throw new NotFoundException('От этого объекта отписаться нельзя');
        await this.watches.set({kind: notification.subjectKind, id: notification.subjectId}, user.id, false);
    }

    /** Старое чистим: прочитанные — через 90 дней, остальные — через 180 */
    async prune(now = new Date()): Promise<void> {
        const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000);
        await this.notifications.delete({readAt: LessThan(daysAgo(90))});
        await this.notifications.delete({createdAt: LessThan(daysAgo(180))});
    }

    /** Объект удалили — уведомления о нём ведут в пустоту */
    async forget(kind: SubjectKind, ids: readonly number[]): Promise<void> {
        if (!ids.length) return;
        await this.notifications.delete({subjectKind: kind, subjectId: In([...ids])});
        await this.watches.forget(kind, ids);
    }

    /** Свои уведомления по проектам, которые человек видит сейчас */
    private scoped(user: AuthUser, filter: NotificationFilter): SelectQueryBuilder<NotificationEntity> {
        const query = this.notifications.createQueryBuilder('notification').where('notification.userId = :userId', {userId: user.id})
            .andWhere('notification.subjectKind NOT IN (:...removedKinds)', {removedKinds: [SubjectKind.Scenario, SubjectKind.Run]});
        if (user.role !== UserRole.Admin) {
            query.andWhere('EXISTS (SELECT 1 FROM project_members member WHERE member.project_id = notification.project_id AND member.user_id = :userId)');
        }
        if (filter === NotificationFilter.Unread) query.andWhere('notification.readAt IS NULL');
        if (filter === NotificationFilter.Mentions) query.andWhere('notification.type = :mention', {mention: NotificationType.Mention});
        if (filter === NotificationFilter.Direct) query.andWhere('notification.direct = true');
        return query;
    }

    /** Без автора действия, без повторов; только активные участники, которым виден объект, и админы */
    private async audience(input: NewNotification): Promise<number[]> {
        const ids = [...new Set(input.recipients.filter((id): id is number => typeof id === 'number' && id !== input.actorId))];
        if (!ids.length) return [];
        const wiki = input.subject.kind === SubjectKind.WikiPage || input.subject.kind === SubjectKind.Project;
        const members = new Map(input.project.members.map((member) => [member.userId, member]));
        const users = await this.users.find({select: {id: true, role: true, active: true}, where: {id: In(ids)}});
        return users
            .filter((user) => user.active)
            .filter((user) => {
                const member = members.get(user.id);
                if (!member) return user.role === UserRole.Admin;
                return wiki || member.role !== ProjectRole.Member;
            })
            .map((user) => user.id);
    }
}
