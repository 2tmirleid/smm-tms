import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn} from "typeorm";
import {ProjectEntity} from "./project.entity.js";
import {UserEntity} from "./user.entity.js";
import type {WikiDoc} from "./wiki.page.entity.js";
import {WikiPageEntity} from "./wiki.page.entity.js";

/** Значок шаблона в галерее «Новая страница» (макет N4) */
export enum WikiTemplateIcon {
    File = 'file',
    User = 'user',
    Server = 'server',
    Target = 'target',
    Refresh = 'refresh',
    Bug = 'bug',
    Book = 'book',
    Checklist = 'checklist',
}

/**
 * Шаблон страницы вики — копия страницы на момент «Сделать шаблоном»: название, текст и срок перепроверки.
 * Картинки копируются вместе с ним, чтобы шаблон не зависел от исходной страницы
 */
@Entity({name: 'wiki_templates'})
export class WikiTemplateEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Index()
    @Column({name: 'project_id'})
    projectId: number;

    @ManyToOne(() => ProjectEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'project_id'})
    project: ProjectEntity;

    // «Инструкция к стенду» — как шаблон называется в галерее
    @Column({type: 'varchar', length: 255})
    name: string;

    @Column({type: 'text', nullable: true})
    description: string | null;

    @Column({type: 'varchar', length: 20, default: WikiTemplateIcon.File})
    icon: WikiTemplateIcon;

    // «[Название стенда]: инструкция» — название новой страницы по умолчанию
    @Column({name: 'page_title', type: 'varchar', length: 255})
    pageTitle: string;

    @Column({type: 'jsonb'})
    content: WikiDoc;

    @Column({name: 'review_interval_months', type: 'int', nullable: true})
    reviewIntervalMonths: number | null;

    // Сколько страниц создали по шаблону
    @Column({name: 'usage_count', type: 'int', default: 0})
    usageCount: number;

    @Column({name: 'source_page_id', type: 'int', nullable: true})
    sourcePageId: number | null;

    @ManyToOne(() => WikiPageEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'source_page_id'})
    sourcePage: WikiPageEntity | null;

    @Column({name: 'created_by_id', type: 'int', nullable: true})
    createdById: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'created_by_id'})
    createdBy: UserEntity | null;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;

    @UpdateDateColumn({name: 'updated_at', type: 'timestamptz'})
    updatedAt: Date;
}
