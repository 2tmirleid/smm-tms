import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn} from "typeorm";
import {ProjectEntity} from "./project.entity.js";
import {TestPlanEntity} from "./test.plan.entity.js";
import {UserEntity} from "./user.entity.js";

/** Идёт, пока лид не завершит или не прервёт прогон вручную */
export enum TestRunStatus {
    Running = 'running',
    Completed = 'completed',
    Aborted = 'aborted',
}

/** Откуда пришли результаты автотестов: пайплайн GitLab и что в нём не нашлось в каталоге */
export interface RunCiInfo {
    pipelineId: string | null;
    pipelineUrl: string | null;
    ref: string | null;
    commit: string | null;
    jobUrl: string | null;
    /** Название токена, с которым загрузили */
    tokenName: string;
    uploadedAt: string;
    /** Автотесты из результатов, которых нет в каталоге проекта */
    notInCatalog: {key: string; title: string}[];
    /** Автотесты из каталога, которых нет в этом прогоне (загрузка в прогон плана) */
    notInRun: {key: string; title: string}[];
}

/** Какие автотесты запускать из TMS: все автотесты прогона или только упавшие */
export enum LaunchScope {
    All = 'all',
    Failed = 'failed',
}

/** Последний запуск пайплайна из TMS: что запущено и кем. Результаты потом приходят загрузкой из CI */
export interface RunLaunchInfo {
    pipelineId: number;
    pipelineUrl: string | null;
    ref: string;
    scope: LaunchScope;
    /** Номера автотестов, которые попадут в testplan.json */
    numbers: number[];
    launchedById: number;
    launchedAt: string;
}

/**
 * Прогон — запуск тест-плана на конкретной сборке. Сценарии плана копируются в прогон при запуске
 * (см. TestRunItemEntity), поэтому результаты не зависят от последующих правок плана и сценариев.
 */
@Index(['projectId', 'number'], {unique: true})
@Entity({name: 'test_runs'})
export class TestRunEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({name: 'project_id'})
    projectId: number;

    @ManyToOne(() => ProjectEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'project_id'})
    project: ProjectEntity;

    // Номер внутри проекта: RUN-418
    @Column({type: 'int'})
    number: number;

    // План, из которого запущен; удалённый план оставляет прогоны с его названием
    @Index()
    @Column({name: 'plan_id', type: 'int', nullable: true})
    planId: number | null;

    @ManyToOne(() => TestPlanEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'plan_id'})
    plan: TestPlanEntity | null;

    // Название плана на момент запуска
    @Column({type: 'varchar', length: 255})
    name: string;

    // «по деплою на stage», «деплой откатили»
    @Column({type: 'text', nullable: true})
    comment: string | null;

    @Column({type: 'enum', enum: TestRunStatus, default: TestRunStatus.Running})
    status: TestRunStatus;

    @Column({type: 'varchar', length: 100, nullable: true})
    build: string | null;

    @Column({type: 'varchar', length: 100, nullable: true})
    stand: string | null;

    // Дата без времени, строкой YYYY-MM-DD — как у плана
    @Column({type: 'date', nullable: true})
    deadline: string | null;

    @Column({name: 'created_by_id', type: 'int', nullable: true})
    createdById: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'created_by_id'})
    createdBy: UserEntity | null;

    @CreateDateColumn({name: 'started_at', type: 'timestamptz'})
    startedAt: Date;

    // Когда завершили или прервали
    @Column({name: 'finished_at', type: 'timestamptz', nullable: true})
    finishedAt: Date | null;

    // Результаты автотестов из GitLab CI; null — в прогон из CI ничего не загружали
    @Column({type: 'jsonb', nullable: true})
    ci: RunCiInfo | null;

    // Последний запуск автотестов в GitLab из TMS; null — из TMS не запускали
    @Column({type: 'jsonb', nullable: true})
    launch: RunLaunchInfo | null;
}
