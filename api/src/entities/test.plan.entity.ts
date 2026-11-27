import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn} from "typeorm";
import {ProjectEntity} from "./project.entity.js";
import {UserEntity} from "./user.entity.js";

/** Статус плана выставляется вручную; архив — отдельно (archivedAt), чтобы при возврате статус сохранился */
export enum TestPlanStatus {
    Draft = 'draft',
    Planned = 'planned',
    InProgress = 'in_progress',
    Completed = 'completed',
}

/**
 * Тест-план: набор сценариев с исполнителями, сроком, сборкой и стендом.
 * Запускается через прогоны (их пока нет), сам результатов не хранит.
 */
@Entity({name: 'test_plans'})
export class TestPlanEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Index()
    @Column({name: 'project_id'})
    projectId: number;

    @ManyToOne(() => ProjectEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'project_id'})
    project: ProjectEntity;

    @Column({type: 'varchar', length: 255})
    name: string;

    @Column({type: 'text', nullable: true})
    description: string | null;

    @Column({type: 'enum', enum: TestPlanStatus, default: TestPlanStatus.Draft})
    status: TestPlanStatus;

    // Дата без времени: «до 25 сент.»; node-postgres отдаёт её строкой YYYY-MM-DD
    @Column({type: 'date', nullable: true})
    deadline: string | null;

    // Сборка и стенд — свободным текстом: 4.9.0-rc3, stage-2
    @Column({type: 'varchar', length: 100, nullable: true})
    build: string | null;

    @Column({type: 'varchar', length: 100, nullable: true})
    stand: string | null;

    @Column({name: 'archived_at', type: 'timestamptz', nullable: true})
    archivedAt: Date | null;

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
