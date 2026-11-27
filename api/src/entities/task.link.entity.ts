import {Check, Entity, ForeignKey, Index, PrimaryColumn} from "typeorm";
import {TaskEntity} from "./task.entity.js";

@Entity({name: 'task_links'})
@Check('task_links_order_check', 'first_number < second_number')
@Index('task_links_second_idx', ['projectId', 'secondNumber'])
@ForeignKey(() => TaskEntity, ['projectId', 'firstNumber'], ['projectId', 'number'], {name: 'task_links_first_fk', onDelete: 'CASCADE'})
@ForeignKey(() => TaskEntity, ['projectId', 'secondNumber'], ['projectId', 'number'], {name: 'task_links_second_fk', onDelete: 'CASCADE'})
export class TaskLinkEntity {
    @PrimaryColumn({name: 'project_id', type: 'int'})
    projectId: number;

    @PrimaryColumn({name: 'first_number', type: 'int'})
    firstNumber: number;

    @PrimaryColumn({name: 'second_number', type: 'int'})
    secondNumber: number;
}
