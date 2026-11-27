import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn} from "typeorm";
import {ProjectEntity} from "./project.entity.js";

/** Папка в дереве сценариев проекта. parentId = null — папка в корне */
export const FOLDER_NAME_MAX = 255;

@Entity({name: 'scenario_folders'})
export class ScenarioFolderEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Index()
    @Column({name: 'project_id'})
    projectId: number;

    @ManyToOne(() => ProjectEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'project_id'})
    project: ProjectEntity;

    @Index()
    @Column({name: 'parent_id', type: 'int', nullable: true})
    parentId: number | null;

    // Удаление папки удаляет и всё её содержимое
    @ManyToOne(() => ScenarioFolderEntity, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'parent_id'})
    parent: ScenarioFolderEntity | null;

    @Column({type: 'varchar', length: FOLDER_NAME_MAX})
    name: string;

    // Порядок среди соседних папок; задаётся перетаскиванием
    @Column({type: 'int', default: 0})
    position: number;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;

    @UpdateDateColumn({name: 'updated_at', type: 'timestamptz'})
    updatedAt: Date;
}
