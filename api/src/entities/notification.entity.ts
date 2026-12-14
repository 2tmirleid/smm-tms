import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn} from "typeorm";
import {ProjectEntity} from "./project.entity.js";
import {UserEntity} from "./user.entity.js";

/** О чём уведомление: вид объекта; ссылку на него клиент собирает из data */
export enum SubjectKind {
    Scenario = 'scenario',
    Task = 'task',
    Defect = 'defect',
    Run = 'run',
    WikiPage = 'wiki_page',
    Project = 'project',
}

/** Событие. Тексты собирает клиент по type и data (см. notification.types.ts) */
export enum NotificationType {
    RunAssigned = 'run_assigned',
    RunFinished = 'run_finished',
    CiFailed = 'ci_failed',
    DefectCreated = 'defect_created',
    DefectStatus = 'defect_status',
    TaskComment = 'task_comment',
    DefectComment = 'defect_comment',
    ScenarioReview = 'scenario_review',
    ScenarioReviewed = 'scenario_reviewed',
    ScenarioComment = 'scenario_comment',
    WikiComment = 'wiki_comment',
    WikiOutdated = 'wiki_outdated',
    WikiReviewDue = 'wiki_review_due',
    WikiEdited = 'wiki_edited',
    Mention = 'mention',
    ProjectAdded = 'project_added',
    ProjectRole = 'project_role',
}

/** Уведомление одному получателю. Прочитано — readAt; красную точку на колокольчике гасит users.notifications_seen_at */
@Index(['userId', 'id'])
@Entity({name: 'notifications'})
export class NotificationEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({name: 'user_id'})
    userId: number;

    @ManyToOne(() => UserEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'user_id'})
    user: UserEntity;

    @Column({name: 'project_id'})
    projectId: number;

    @ManyToOne(() => ProjectEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'project_id'})
    project: ProjectEntity;

    @Column({type: 'varchar', length: 40})
    type: NotificationType;

    /** Кто сделал; null — система (CI, напоминание о проверке) */
    @Column({name: 'actor_id', type: 'int', nullable: true})
    actorId: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'actor_id'})
    actor: UserEntity | null;

    @Column({name: 'subject_kind', type: 'varchar', length: 20})
    subjectKind: SubjectKind;

    /** id объекта в базе (сценария, дефекта, прогона, страницы, проекта) — по нему отписываются */
    @Column({name: 'subject_id', type: 'int'})
    subjectId: number;

    /** Номера, названия, счётчики, отрывок комментария — всё, что нужно для текста и ссылки */
    @Column({type: 'jsonb', default: () => `'{}'`})
    data: Record<string, unknown>;

    /** «Мне»: событие требует получателя (назначили, ревью, его страница), а не просто по отслеживаемому */
    @Column({type: 'boolean', default: false})
    direct: boolean;

    @Column({name: 'read_at', type: 'timestamptz', nullable: true})
    readAt: Date | null;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;
}
