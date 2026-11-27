import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn} from "typeorm";
import {ProjectEntity} from "./project.entity.js";
import {ScenarioFolderEntity} from "./scenario.folder.entity.js";
import {UserEntity} from "./user.entity.js";

export enum ScenarioType {
    Case = 'case',
    Checklist = 'checklist',
    // Появляется только импортом результатов Allure; название и шаги — из кода
    Autotest = 'autotest',
}

export enum ScenarioStatus {
    Draft = 'draft',
    Review = 'review',
    Active = 'active',
    Archived = 'archived',
}

export enum ScenarioPriority {
    Low = 'low',
    Medium = 'medium',
    High = 'high',
    Critical = 'critical',
}

/** Шаг тест-кейса или пункт чек-листа (у пункта нет ожидаемого результата) */
export interface PlainStep {
    action: string;
    expected: string | null;
}

/** Ссылка на общий шаг: его содержимое правится в одном месте сразу для всех сценариев */
export interface SharedStepRef {
    sharedStepId: number;
}

/** Заголовок раздела: группирует шаги под ним до следующего раздела («Тарифы», «Пени»). Номера шагов сквозные */
export interface StepSection {
    section: string;
}

export type ScenarioStep = PlainStep | SharedStepRef | StepSection;

/** Шаг автотеста — @Step из кода: название и вложенные шаги. Параметры не храним: в них бывают токены */
export interface AutoStep {
    name: string;
    steps?: AutoStep[];
}

export const isSharedStepRef = (step: ScenarioStep): step is SharedStepRef => 'sharedStepId' in step;
export const isStepSection = (step: ScenarioStep): step is StepSection => 'section' in step;

/** Сценарий — тест-кейс, чек-лист или автотест. Тип задаётся при создании и дальше не меняется */
@Index(['projectId', 'number'], {unique: true})
@Index(['projectId', 'autotestKey'], {unique: true})
@Entity({name: 'scenarios'})
export class ScenarioEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({name: 'project_id'})
    projectId: number;

    @ManyToOne(() => ProjectEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'project_id'})
    project: ProjectEntity;

    // Номер внутри проекта: вместе с ключом проекта даёт ID вида BILL-1042
    @Column({type: 'int'})
    number: number;

    // null — сценарий в корне дерева
    @Index()
    @Column({name: 'folder_id', type: 'int', nullable: true})
    folderId: number | null;

    @ManyToOne(() => ScenarioFolderEntity, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'folder_id'})
    folder: ScenarioFolderEntity | null;

    @Column({type: 'enum', enum: ScenarioType})
    type: ScenarioType;

    @Column({type: 'varchar', length: 500})
    title: string;

    @Column({type: 'text', nullable: true})
    description: string | null;

    @Column({type: 'text', nullable: true})
    preconditions: string | null;

    @Column({type: 'jsonb', default: () => `'[]'`})
    steps: ScenarioStep[];

    // «Итоговый результат» тест-кейса
    @Column({name: 'expected_result', type: 'text', nullable: true})
    expectedResult: string | null;

    // Автотест: fullName из Allure (пакет.Класс.метод) — по нему повторный импорт находит тот же автотест
    @Column({name: 'autotest_key', type: 'varchar', length: 1000, nullable: true})
    autotestKey: string | null;

    // Автотест: шаги из последнего импорта; у тест-кейса и чек-листа — null
    @Column({name: 'auto_steps', type: 'jsonb', nullable: true})
    autoSteps: AutoStep[] | null;

    @Column({type: 'enum', enum: ScenarioStatus, default: ScenarioStatus.Draft})
    status: ScenarioStatus;

    @Column({type: 'enum', enum: ScenarioPriority, default: ScenarioPriority.Medium})
    priority: ScenarioPriority;

    @Column({name: 'owner_id', type: 'int', nullable: true})
    ownerId: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'owner_id'})
    owner: UserEntity | null;

    @Column({name: 'reviewer_id', type: 'int', nullable: true})
    reviewerId: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'reviewer_id'})
    reviewer: UserEntity | null;

    @Column({type: 'text', array: true, default: () => `'{}'`})
    tags: string[];

    // Адреса задач Jira (https://jira.company.ru/browse/PLT-297); в интерфейсе — «{логотип} PLT-297»
    @Column({name: 'jira_links', type: 'text', array: true, default: () => `'{}'`})
    jiraLinks: string[];

    // Порядок среди соседних сценариев в папке; задаётся перетаскиванием
    @Column({type: 'int', default: 0})
    position: number;

    // Растёт с каждым сохранением; по нему же ловим одновременную правку (см. ScenarioService.update)
    @Column({type: 'int', default: 1})
    version: number;

    @Column({name: 'created_by_id', type: 'int', nullable: true})
    createdById: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'created_by_id'})
    createdBy: UserEntity | null;

    @Column({name: 'updated_by_id', type: 'int', nullable: true})
    updatedById: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'updated_by_id'})
    updatedBy: UserEntity | null;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;

    // Время последней версии; ставится вручную, чтобы перемещение по дереву не считалось правкой
    @Column({name: 'updated_at', type: 'timestamptz', default: () => 'now()'})
    updatedAt: Date;
}
