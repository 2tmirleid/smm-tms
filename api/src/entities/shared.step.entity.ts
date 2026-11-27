import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn, VirtualColumn} from "typeorm";
import {ProjectEntity} from "./project.entity.js";
import type {PlainStep} from "./scenario.entity.js";

/** Общий шаг: группа шагов, которая вставляется в сценарии ссылкой и правится в одном месте */
@Entity({name: 'shared_steps'})
export class SharedStepEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Index()
    @Column({name: 'project_id'})
    projectId: number;

    @ManyToOne(() => ProjectEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'project_id'})
    project: ProjectEntity;

    @Column({type: 'varchar', length: 500})
    title: string;

    @Column({type: 'jsonb', default: () => `'[]'`})
    steps: PlainStep[];

    // В скольких сценариях используется: «общий шаг · используется в 38 кейсах»
    @VirtualColumn({
        type: 'int',
        query: (alias) => `SELECT COUNT(*) FROM scenarios s WHERE s.steps @> jsonb_build_array(jsonb_build_object('sharedStepId', ${alias}.id))`,
        transformer: {from: Number, to: Number},
    })
    usedIn: number;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;

    @UpdateDateColumn({name: 'updated_at', type: 'timestamptz'})
    updatedAt: Date;
}
