import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn} from "typeorm";
import {ProjectEntity} from "./project.entity.js";
import type {ScenarioPriority, ScenarioStatus, ScenarioType} from "./scenario.entity.js";
import {UserEntity} from "./user.entity.js";

/** Условия отбора сценариев в дереве; пустое условие — без ограничения */
export interface ScenarioFilterCriteria {
    search?: string;
    types?: ScenarioType[];
    statuses?: ScenarioStatus[];
    priorities?: ScenarioPriority[];
    ownerIds?: number[];
    tags?: string[];
}

/** Личный сохранённый фильтр — чип над деревом сценариев. Виден только своему автору */
@Index(['userId', 'projectId'])
@Entity({name: 'scenario_filters'})
export class ScenarioFilterEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({name: 'project_id'})
    projectId: number;

    @ManyToOne(() => ProjectEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'project_id'})
    project: ProjectEntity;

    @Column({name: 'user_id'})
    userId: number;

    @ManyToOne(() => UserEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'user_id'})
    user: UserEntity;

    @Column({type: 'varchar', length: 60})
    name: string;

    @Column({type: 'jsonb'})
    criteria: ScenarioFilterCriteria;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;
}
