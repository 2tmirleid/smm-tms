import {Injectable, OnApplicationShutdown, OnApplicationBootstrap} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {In, Repository} from "typeorm";
import {NotificationType, SubjectKind} from "../entities/notification.entity.js";
import {ProjectEntity} from "../entities/project.entity.js";
import {WikiPageEntity} from "../entities/wiki.page.entity.js";
import {NotificationEvents} from "./notification.events.js";
import {NotificationService} from "./notification.service.js";

const HOUR_MS = 60 * 60 * 1000;

/**
 * Раз в час: владельцам страниц, у которых подошёл срок проверки, — одно напоминание на срок
 * (следующее — только после новой проверки); заодно чистит старые уведомления. В e2e-тестах не запускается
 */
@Injectable()
export class WikiReviewReminder implements OnApplicationBootstrap, OnApplicationShutdown {
    private timer: NodeJS.Timeout | null = null;

    constructor(
        @InjectRepository(WikiPageEntity) private readonly pages: Repository<WikiPageEntity>,
        @InjectRepository(ProjectEntity) private readonly projects: Repository<ProjectEntity>,
        private readonly events: NotificationEvents,
        private readonly notifications: NotificationService,
    ) {}

    onApplicationBootstrap(): void {
        if (process.env.VITEST) return;
        this.timer = setInterval(() => void this.tick(), HOUR_MS);
        this.timer.unref();
        void this.tick();
    }

    onApplicationShutdown(): void {
        if (this.timer) clearInterval(this.timer);
    }

    async tick(now = new Date()): Promise<void> {
        try {
            await this.remindDue(now);
            await this.notifications.prune(now);
        } catch (error) {
            console.error('Напоминания о проверке вики не разосланы', error);
        }
    }

    /** Опубликованные страницы с владельцем, срок проверки которых прошёл, а напоминания после последней проверки не было */
    async remindDue(now = new Date()): Promise<void> {
        const due = await this.pages.createQueryBuilder('page')
            .where('page.publishedAt IS NOT NULL AND page.ownerId IS NOT NULL AND page.reviewIntervalMonths IS NOT NULL')
            .andWhere(`COALESCE(page.reviewedAt, page.publishedAt) + make_interval(months => page.reviewIntervalMonths) <= :now`, {now})
            .andWhere(`NOT EXISTS (SELECT 1 FROM notifications notice WHERE notice.type = :type AND notice.subject_kind = :kind
                AND notice.subject_id = page.id AND notice.created_at >= COALESCE(page.reviewed_at, page.published_at))`,
            {type: NotificationType.WikiReviewDue, kind: SubjectKind.WikiPage})
            .getMany();
        if (!due.length) return;

        const projects = await this.projects.find({where: {id: In([...new Set(due.map((page) => page.projectId))])}, relations: {members: {user: true}}});
        const byId = new Map(projects.map((project) => [project.id, project]));
        for (const page of due) {
            const project = byId.get(page.projectId);
            if (project && !project.archivedAt) await this.events.pageReviewDue(project, page);
        }
    }
}
