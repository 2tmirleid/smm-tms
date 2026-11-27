import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn} from "typeorm";
import {ScenarioEntity} from "./scenario.entity.js";
import {TestPlanEntity} from "./test.plan.entity.js";
import {UserEntity} from "./user.entity.js";

/** Сценарий в составе плана и его исполнитель. Удалённый сценарий пропадает из планов вместе со строкой */
@Entity({name: 'test_plan_items'})
export class TestPlanItemEntity {
    @PrimaryColumn({name: 'plan_id'})
    planId: number;

    @ManyToOne(() => TestPlanEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'plan_id'})
    plan: TestPlanEntity;

    @Index()
    @PrimaryColumn({name: 'scenario_id'})
    scenarioId: number;

    @ManyToOne(() => ScenarioEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'scenario_id'})
    scenario: ScenarioEntity;

    @Index()
    @Column({name: 'assignee_id', type: 'int', nullable: true})
    assigneeId: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'assignee_id'})
    assignee: UserEntity | null;

    @CreateDateColumn({name: 'added_at', type: 'timestamptz'})
    addedAt: Date;
}
