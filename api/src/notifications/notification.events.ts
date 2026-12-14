import {Injectable} from "@nestjs/common";
import type {DefectEntity} from "../entities/defect.entity.js";
import {NotificationType, SubjectKind} from "../entities/notification.entity.js";
import type {ProjectEntity} from "../entities/project.entity.js";
import {ProjectRole} from "../entities/project.member.entity.js";
import type {WikiPageEntity} from "../entities/wiki.page.entity.js";
import {mentionedIn} from "./mentions.js";
import {NotificationService} from "./notification.service.js";
import {Subject, WatchService} from "./watch.service.js";

const EXCERPT_LENGTH = 200;

const excerpt = (text: string) => (text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH).trimEnd()}…` : text);

const usersWith = (project: ProjectEntity, roles: readonly ProjectRole[]) =>
    project.members.filter((member) => roles.includes(member.role)).map((member) => member.userId);

export const defectSubject = (defect: DefectEntity): Subject => ({kind: SubjectKind.Defect, id: defect.id});
export const pageSubject = (page: WikiPageEntity): Subject => ({kind: SubjectKind.WikiPage, id: page.id});

/** Где оставили комментарий: объект, его подпись в уведомлении и кто подписан на него сам */
export interface CommentTarget {
    subject: Subject;
    type: NotificationType.TaskComment | NotificationType.DefectComment | NotificationType.WikiComment;
    /** number и title — сценарий/дефект; pageId и title — страница */
    data: Record<string, unknown>;
    /** Автор, владелец объекта: подписываются на обсуждение сами */
    participants: readonly (number | null)[];
}

/**
 * События TMS → уведомления: кто их получает, решается здесь. Сервисы разделов зовут эти методы после
 * сохранения; ошибки уведомлений не должны ломать само действие, поэтому всё — через safe()
 */
@Injectable()
export class NotificationEvents {
    constructor(
        private readonly notifications: NotificationService,
        private readonly watches: WatchService,
    ) {}

    /** Новый дефект: лиду. Автор подписывается на дефект */
    defectCreated(project: ProjectEntity, defect: DefectEntity, actorId: number): Promise<void> {
        return this.safe(async () => {
            await this.watches.auto(defectSubject(defect), [actorId]);
            await this.notifications.notify({
                project, type: NotificationType.DefectCreated, actorId,
                subject: defectSubject(defect),
                data: {number: defect.number, title: defect.title, severity: defect.severity},
                recipients: usersWith(project, [ProjectRole.Lead]),
            });
        });
    }

    /** Статус дефекта сменился: отслеживающим */
    defectStatusChanged(project: ProjectEntity, defect: DefectEntity, from: string, actorId: number): Promise<void> {
        return this.safe(async () => this.notifications.notify({
            project, type: NotificationType.DefectStatus, actorId,
            subject: defectSubject(defect),
            data: {number: defect.number, title: defect.title, from, to: defect.status},
            recipients: await this.watchers(defectSubject(defect), [defect.createdById]),
        }));
    }

    /**
     * Комментарий: упомянутым (@ник) — «упоминание», остальным отслеживающим — «комментарий».
     * Автор комментария подписывается на обсуждение
     */
    commented(project: ProjectEntity, target: CommentTarget, body: string, actorId: number): Promise<void> {
        return this.safe(async () => {
            await this.watches.auto(target.subject, [actorId]);
            const wikiOnly = target.subject.kind === SubjectKind.WikiPage;
            const mentioned = mentionedIn(project, body, wikiOnly).filter((id) => id !== actorId);
            const text = excerpt(body);
            await this.notifications.notify({
                project, type: NotificationType.Mention, actorId, subject: target.subject,
                data: {...target.data, excerpt: text},
                recipients: mentioned,
            });
            const watchers = await this.watchers(target.subject, target.participants);
            await this.notifications.notify({
                project, type: target.type, actorId, subject: target.subject,
                data: {...target.data, excerpt: text},
                recipients: watchers.filter((id) => !mentioned.includes(id)),
            });
        });
    }

    /** Страница вики у автора и владельца отслеживается сама */
    pageCreated(page: WikiPageEntity, actorId: number): Promise<void> {
        return this.safe(() => this.watches.auto(pageSubject(page), [actorId, page.ownerId]));
    }

    /** Отметили «устарело» — владельцу, с причиной */
    pageOutdated(project: ProjectEntity, page: WikiPageEntity, actorId: number): Promise<void> {
        return this.safe(() => this.notifications.notify({
            project, type: NotificationType.WikiOutdated, actorId, direct: true, subject: pageSubject(page),
            data: {pageId: page.id, title: page.title, reason: page.outdatedReason},
            recipients: [page.ownerId],
        }));
    }

    /** Новая версия страницы: отслеживающим, если автор правки не снял «Уведомить отслеживающих» */
    pagePublished(project: ProjectEntity, page: WikiPageEntity, notifyWatchers: boolean, actorId: number): Promise<void> {
        return this.safe(async () => {
            await this.watches.auto(pageSubject(page), [actorId, page.ownerId]);
            if (!notifyWatchers || page.version < 2) return;
            await this.notifications.notify({
                project, type: NotificationType.WikiEdited, actorId, subject: pageSubject(page),
                data: {pageId: page.id, title: page.title, version: page.version, changeNote: page.changeNote},
                recipients: await this.watchers(pageSubject(page), [page.ownerId]),
            });
        });
    }

    /** Подошёл срок проверки — владельцу (зовёт WikiReviewReminder раз в час) */
    pageReviewDue(project: ProjectEntity, page: WikiPageEntity): Promise<void> {
        return this.safe(() => this.notifications.notify({
            project, type: NotificationType.WikiReviewDue, actorId: null, direct: true, subject: pageSubject(page),
            data: {pageId: page.id, title: page.title},
            recipients: [page.ownerId],
        }));
    }

    /** Добавили в проект или сменили роль — самому человеку */
    memberRole(project: ProjectEntity, userId: number, role: ProjectRole, added: boolean, actorId: number): Promise<void> {
        return this.safe(() => this.notifications.notify({
            project, type: added ? NotificationType.ProjectAdded : NotificationType.ProjectRole, actorId, direct: true,
            subject: {kind: SubjectKind.Project, id: project.id},
            data: {role},
            recipients: [userId],
        }));
    }

    /** Отслеживающие объекта; участники подписываются сами, если ещё не подписаны и не отписывались */
    private async watchers(subject: Subject, participants: readonly (number | null)[]): Promise<number[]> {
        await this.watches.auto(subject, participants);
        return this.watches.watcherIds(subject);
    }

    // Уведомление — побочный эффект: если оно не записалось, само действие пользователя уже сделано
    private async safe(send: () => Promise<unknown>): Promise<void> {
        try {
            await send();
        } catch (error) {
            console.error('Не удалось записать уведомление', error);
        }
    }
}
