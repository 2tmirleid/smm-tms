import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn} from "typeorm";
import {ProjectEntity} from "./project.entity.js";

export const WIKI_SECTION_NAME_MAX = 255;

/** Раздел в дереве вики проекта — как папка сценариев. parentId = null — раздел в корне */
@Entity({name: 'wiki_sections'})
export class WikiSectionEntity {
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

    // Удаляя раздел, сервис сначала поднимает его содержимое к родителю; каскад — только на случай удаления проекта
    @ManyToOne(() => WikiSectionEntity, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'parent_id'})
    parent: WikiSectionEntity | null;

    @Column({type: 'varchar', length: WIKI_SECTION_NAME_MAX})
    name: string;

    // Порядок среди соседних разделов; задаётся перетаскиванием
    @Column({type: 'int', default: 0})
    position: number;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;

    @UpdateDateColumn({name: 'updated_at', type: 'timestamptz'})
    updatedAt: Date;
}
