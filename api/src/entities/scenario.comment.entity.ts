import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn} from "typeorm";
import {ScenarioEntity} from "./scenario.entity.js";
import {UserEntity} from "./user.entity.js";

/** Комментарий в «Обсуждении» сценария. Текст — Markdown */
@Entity({name: 'scenario_comments'})
export class ScenarioCommentEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Index()
    @Column({name: 'scenario_id'})
    scenarioId: number;

    @ManyToOne(() => ScenarioEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'scenario_id'})
    scenario: ScenarioEntity;

    @Column({name: 'author_id', type: 'int', nullable: true})
    authorId: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'author_id'})
    author: UserEntity | null;

    @Column({type: 'text'})
    body: string;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;

    @UpdateDateColumn({name: 'updated_at', type: 'timestamptz'})
    updatedAt: Date;
}
