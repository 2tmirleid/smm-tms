import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn} from "typeorm";
import {ProjectEntity} from "./project.entity.js";
import {UserEntity} from "./user.entity.js";

/** Статус меняется свободно — любой на любой */
export enum DefectStatus {
    New = 'new',
    InProgress = 'in_progress',
    Fixed = 'fixed',
    Reopened = 'reopened',
    Closed = 'closed',
    Rejected = 'rejected',
}

/** Открытые — всё, кроме закрытых и отклонённых */
export const OPEN_DEFECT_STATUSES: readonly DefectStatus[] = [DefectStatus.New, DefectStatus.InProgress, DefectStatus.Fixed, DefectStatus.Reopened];

export enum DefectSeverity {
    Blocker = 'blocker',
    Critical = 'critical',
    High = 'high',
    Medium = 'medium',
    Low = 'low',
}

/** Дефект проекта: BUG-12. Где найден — DefectLinkEntity, история статусов — DefectStatusChangeEntity */
@Index(['projectId', 'number'], {unique: true})
@Entity({name: 'defects'})
export class DefectEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({name: 'project_id'})
    projectId: number;

    @ManyToOne(() => ProjectEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'project_id'})
    project: ProjectEntity;

    // Номер внутри проекта: BUG-12
    @Column({type: 'int'})
    number: number;

    @Column({type: 'varchar', length: 500})
    title: string;

    @Column({type: 'text', nullable: true})
    preconditions: string | null;

    // Шаги воспроизведения — по действию на шаг
    @Column({type: 'jsonb', default: () => `'[]'`})
    steps: string[];

    @Column({name: 'actual_result', type: 'text'})
    actualResult: string;

    @Column({name: 'expected_result', type: 'text'})
    expectedResult: string;

    @Column({type: 'enum', enum: DefectSeverity})
    severity: DefectSeverity;

    @Column({type: 'enum', enum: DefectStatus, enumName: 'defect_status_enum', default: DefectStatus.New})
    status: DefectStatus;

    @Column({type: 'varchar', length: 100})
    build: string;

    @Column({type: 'varchar', length: 100, nullable: true})
    stand: string | null;

    // Тикет в Jira — только ссылка или ключ (BLNG-2214): статусы ведутся здесь
    @Column({name: 'jira_link', type: 'varchar', length: 2000, nullable: true})
    jiraLink: string | null;

    @Column({name: 'created_by_id', type: 'int', nullable: true})
    createdById: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'created_by_id'})
    createdBy: UserEntity | null;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;

    @UpdateDateColumn({name: 'updated_at', type: 'timestamptz'})
    updatedAt: Date;
}
