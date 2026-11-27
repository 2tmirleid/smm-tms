import {TaskEntity} from "./task.entity.js";
import {NoteEntity} from "./note.entity.js";
import {Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn} from "typeorm";
import {DefectEntity} from "./defect.entity.js";
import {ScenarioEntity} from "./scenario.entity.js";
import {TestRunItemEntity} from "./test.run.item.entity.js";
import {UserEntity} from "./user.entity.js";
import {WikiPageEntity} from "./wiki.page.entity.js";
import {WikiTemplateEntity} from "./wiki.template.entity.js";

/**
 * Приложенный файл. Принадлежит сценарию, результату сценария в прогоне (тогда может относиться
 * к конкретному шагу), дефекту, странице или шаблону вики. Сам файл лежит на диске под storageName, см. AttachmentStorage
 */
@Check('"scenario_id" IS NOT NULL OR "run_item_id" IS NOT NULL OR "defect_id" IS NOT NULL OR "wiki_page_id" IS NOT NULL OR "wiki_template_id" IS NOT NULL OR "note_id" IS NOT NULL OR "task_id" IS NOT NULL')
@Entity({name: 'attachments'})
export class AttachmentEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Index()
    @Column({name: 'scenario_id', type: 'int', nullable: true})
    scenarioId: number | null;

    @ManyToOne(() => ScenarioEntity, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'scenario_id'})
    scenario: ScenarioEntity | null;

    @Index()
    @Column({name: 'run_item_id', type: 'int', nullable: true})
    runItemId: number | null;

    @ManyToOne(() => TestRunItemEntity, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'run_item_id'})
    runItem: TestRunItemEntity | null;

    @Index()
    @Column({name: 'defect_id', type: 'int', nullable: true})
    defectId: number | null;

    @ManyToOne(() => DefectEntity, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'defect_id'})
    defect: DefectEntity | null;

    @Index()
    @Column({name: 'wiki_page_id', type: 'int', nullable: true})
    wikiPageId: number | null;

    @ManyToOne(() => WikiPageEntity, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'wiki_page_id'})
    wikiPage: WikiPageEntity | null;

    @Index()
    @Column({name: 'wiki_template_id', type: 'int', nullable: true})
    wikiTemplateId: number | null;

    @ManyToOne(() => WikiTemplateEntity, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'wiki_template_id'})
    wikiTemplate: WikiTemplateEntity | null;

    @Index()
    @Column({name: 'note_id', type: 'int', nullable: true})
    noteId: number | null;
    @ManyToOne(() => NoteEntity, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'note_id'})
    note: NoteEntity | null;

    @Index()
    @Column({name: 'task_id', type: 'int', nullable: true})
    taskId: number | null;

    @ManyToOne(() => TaskEntity, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'task_id'})
    task: TaskEntity | null;

    // Номер шага в снимке сценария (индекс в TestRunItemEntity.steps); null — файл ко всему результату
    @Column({name: 'step_index', type: 'int', nullable: true})
    stepIndex: number | null;

    // Имя, под которым файл загрузили и под которым его скачают
    @Column({name: 'file_name', type: 'varchar', length: 255})
    fileName: string;

    @Column({name: 'mime_type', type: 'varchar', length: 255})
    mimeType: string;

    // bigint: ограничения на размер нет, а node-postgres отдаёт bigint строкой
    @Column({type: 'bigint', transformer: {from: Number, to: (value: number) => value}})
    size: number;

    @Column({name: 'storage_name', type: 'varchar', length: 64})
    storageName: string;

    @Column({name: 'uploaded_by_id', type: 'int', nullable: true})
    uploadedById: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'uploaded_by_id'})
    uploadedBy: UserEntity | null;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;
}
