import {Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn} from "typeorm";
import {ScenarioEntity, ScenarioType} from "./scenario.entity.js";
import type {AutoStep, PlainStep, StepSection} from "./scenario.entity.js";
import {TestRunEntity} from "./test.run.entity.js";
import {UserEntity} from "./user.entity.js";

/** Вердикт по сценарию. Нет вердикта — сценарий не начат или ещё в работе */
export enum RunResult {
    Passed = 'passed',
    Failed = 'failed',
    Blocked = 'blocked',
}

export enum StepStatus {
    Passed = 'passed',
    Failed = 'failed',
    Blocked = 'blocked',
    Skipped = 'skipped',
}

/** Общий шаг в снимке: название и действия на момент запуска; отмечается целиком */
export interface SharedStepSnapshot {
    shared: {title: string; steps: PlainStep[]};
}

export type RunStep = PlainStep | StepSection | SharedStepSnapshot;

/** Отметка шага; comment — фактический результат у непройденного или причина у блокированного */
export interface StepResult {
    status: StepStatus;
    comment: string | null;
}

/** Статус в Allure: broken — тест упал не на проверке, а с ошибкой */
export type AllureStatus = 'passed' | 'failed' | 'broken' | 'skipped';

/** Шаг автотеста в результате запуска: @Step и чем он закончился */
export interface AutoStepResult {
    name: string;
    status: AllureStatus;
    steps?: AutoStepResult[];
}

/** Результат автотеста из GitLab CI. У параметризованного — итог по всем наборам параметров */
export interface AutoRunResult {
    status: AllureStatus;
    durationMs: number;
    /** Сообщение и стектрейс ошибки — из упавшего запуска */
    message: string | null;
    trace: string | null;
    /** Шаги упавшего запуска, а если все прошли — первого */
    steps: AutoStepResult[];
    /** Наборы параметров (если их больше одного): отображаемое имя запуска и статус */
    invocations: {name: string; status: AllureStatus}[];
    /** Прошёл не с первой попытки или Allure сам отметил flaky */
    flaky: boolean;
}

/**
 * Сценарий в прогоне: снимок его содержимого на момент запуска и результат прохождения.
 * Удалённый из проекта сценарий остаётся в прогоне (scenarioId = null) — результаты — это история.
 */
@Index(['runId', 'number'], {unique: true})
@Entity({name: 'test_run_items'})
export class TestRunItemEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({name: 'run_id'})
    runId: number;

    @ManyToOne(() => TestRunEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'run_id'})
    run: TestRunEntity;

    @Index()
    @Column({name: 'scenario_id', type: 'int', nullable: true})
    scenarioId: number | null;

    @ManyToOne(() => ScenarioEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'scenario_id'})
    scenario: ScenarioEntity | null;

    // Снимок сценария: номер, версия и содержимое на момент запуска
    @Column({type: 'int'})
    number: number;

    @Column({name: 'scenario_version', type: 'int'})
    scenarioVersion: number;

    @Column({type: 'enum', enum: ScenarioType})
    type: ScenarioType;

    @Column({type: 'varchar', length: 500})
    title: string;

    @Column({type: 'text', nullable: true})
    description: string | null;

    @Column({type: 'text', nullable: true})
    preconditions: string | null;

    @Column({type: 'jsonb', default: () => `'[]'`})
    steps: RunStep[];

    @Column({name: 'expected_result', type: 'text', nullable: true})
    expectedResult: string | null;

    // Автотест: шаги из каталога на момент запуска; результат запуска — в autoResult
    @Column({name: 'auto_steps', type: 'jsonb', nullable: true})
    autoSteps: AutoStep[] | null;

    // Автотест: результат из GitLab CI; null — ещё не загружали
    @Column({name: 'auto_result', type: 'jsonb', nullable: true})
    autoResult: AutoRunResult | null;

    // Порядок в прогоне — как в плане
    @Column({type: 'int', default: 0})
    position: number;

    @Index()
    @Column({name: 'assignee_id', type: 'int', nullable: true})
    assigneeId: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'assignee_id'})
    assignee: UserEntity | null;

    // Отметки шагов — по индексу в steps; у разделов и неотмеченных шагов null
    @Column({name: 'step_results', type: 'jsonb', default: () => `'[]'`})
    stepResults: (StepResult | null)[];

    @Column({type: 'enum', enum: RunResult, nullable: true})
    result: RunResult | null;

    // Почему провален, чем блокирован; у пройденного — по желанию
    @Column({type: 'text', nullable: true})
    comment: string | null;

    // Первая отметка — «в работе 12:40»
    @Column({name: 'started_at', type: 'timestamptz', nullable: true})
    startedAt: Date | null;

    // Когда вынесен вердикт
    @Column({name: 'finished_at', type: 'timestamptz', nullable: true})
    finishedAt: Date | null;

    // Кто отметил последним: проходить можно и за коллегу
    @Column({name: 'executed_by_id', type: 'int', nullable: true})
    executedById: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'executed_by_id'})
    executedBy: UserEntity | null;
}
