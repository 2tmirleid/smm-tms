import {Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn} from "typeorm";
import {DefectEntity} from "./defect.entity.js";
import {ScenarioEntity} from "./scenario.entity.js";
import {TestRunItemEntity} from "./test.run.item.entity.js";

/**
 * Где найден дефект: сценарий в прогоне (и, возможно, его шаг) — runItemId, или просто сценарий — scenarioId.
 * У связи с прогоном сценарий берётся из сценария прогона: удаление сценария из проекта её не трогает
 */
@Check('"run_item_id" IS NOT NULL OR "scenario_id" IS NOT NULL')
@Entity({name: 'defect_links'})
export class DefectLinkEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Index()
    @Column({name: 'defect_id'})
    defectId: number;

    @ManyToOne(() => DefectEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'defect_id'})
    defect: DefectEntity;

    @Index()
    @Column({name: 'run_item_id', type: 'int', nullable: true})
    runItemId: number | null;

    @ManyToOne(() => TestRunItemEntity, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'run_item_id'})
    runItem: TestRunItemEntity | null;

    @Index()
    @Column({name: 'scenario_id', type: 'int', nullable: true})
    scenarioId: number | null;

    @ManyToOne(() => ScenarioEntity, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'scenario_id'})
    scenario: ScenarioEntity | null;

    // Индекс шага в снимке сценария прогона; null — весь сценарий
    @Column({name: 'step_index', type: 'int', nullable: true})
    stepIndex: number | null;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;
}
