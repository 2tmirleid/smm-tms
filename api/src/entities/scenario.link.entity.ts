import {Check, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn} from "typeorm";
import {ScenarioEntity} from "./scenario.entity.js";

/**
 * Связь «связанные сценарии». Связь двусторонняя, поэтому пара хранится один раз: меньший id — в scenarioId.
 * Сценарий видит связанные с обеих сторон, см. ScenarioLinkService.
 */
@Check('CHK_scenario_links_ordered', `"scenario_id" < "related_id"`)
@Entity({name: 'scenario_links'})
export class ScenarioLinkEntity {
    @PrimaryColumn({name: 'scenario_id'})
    scenarioId: number;

    @ManyToOne(() => ScenarioEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'scenario_id'})
    scenario: ScenarioEntity;

    @Index()
    @PrimaryColumn({name: 'related_id'})
    relatedId: number;

    @ManyToOne(() => ScenarioEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'related_id'})
    related: ScenarioEntity;
}

/** Пара в том порядке, в котором она хранится */
export const linkPair = (a: number, b: number) => ({scenarioId: Math.min(a, b), relatedId: Math.max(a, b)});
