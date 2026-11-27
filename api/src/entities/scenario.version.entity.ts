import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn} from "typeorm";
import {ScenarioEntity} from "./scenario.entity.js";
import {UserEntity} from "./user.entity.js";

/** Изменение одного поля: прежнее и новое значение в том виде, в каком они хранятся в сценарии */
export interface ScenarioChange {
    field: string;
    from: unknown;
    to: unknown;
}

/** Запись истории: кто и когда сохранил версию сценария и что в ней поменялось. У первой версии изменений нет */
@Index(['scenarioId', 'version'], {unique: true})
@Entity({name: 'scenario_versions'})
export class ScenarioVersionEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({name: 'scenario_id'})
    scenarioId: number;

    @ManyToOne(() => ScenarioEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'scenario_id'})
    scenario: ScenarioEntity;

    @Column({type: 'int'})
    version: number;

    @Column({name: 'author_id', type: 'int', nullable: true})
    authorId: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'author_id'})
    author: UserEntity | null;

    @Column({type: 'jsonb', default: () => `'[]'`})
    changes: ScenarioChange[];

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;
}
