import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn} from "typeorm";
import {ProjectEntity} from "./project.entity.js";
import {UserEntity} from "./user.entity.js";
import {WikiSectionEntity} from "./wiki.section.entity.js";

export const WIKI_TITLE_MAX = 255;

/** Документ редактора (ProseMirror/TipTap JSON): {type: 'doc', content: [...]} */
export interface WikiDoc {
    type: 'doc';
    content?: object[];
}

/** Неопубликованная правка: текст и параметры страницы, как их оставили в редакторе */
export interface WikiDraft {
    title: string;
    content: WikiDoc;
    sectionId: number | null;
    ownerId: number | null;
    reviewIntervalMonths: number | null;
    tags: string[];
}

/**
 * Страница вики. Пока publishedAt нет — черновик. Актуальность: каждые reviewIntervalMonths месяцев владелец
 * подтверждает, что страница верна (reviewedAt); любой участник может отметить её устаревшей (outdatedAt + причина)
 */
@Entity({name: 'wiki_pages'})
export class WikiPageEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Index()
    @Column({name: 'project_id'})
    projectId: number;

    @ManyToOne(() => ProjectEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'project_id'})
    project: ProjectEntity;

    @Index()
    @Column({name: 'section_id', type: 'int', nullable: true})
    sectionId: number | null;

    @ManyToOne(() => WikiSectionEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'section_id'})
    section: WikiSectionEntity | null;

    @Column({type: 'varchar', length: WIKI_TITLE_MAX})
    title: string;

    @Column({type: 'jsonb', default: () => `'{"type": "doc"}'`})
    content: WikiDoc;

    // Текст без разметки — для поиска и превью в карточках
    @Column({name: 'content_text', type: 'text', default: ''})
    contentText: string;

    @Column({type: 'text', array: true, default: () => "'{}'"})
    tags: string[];

    // Что изменилось в последней публикации — строка в «Недавних изменениях»
    @Column({name: 'change_note', type: 'text', nullable: true})
    changeNote: string | null;

    // Страницы вики, на которые ведут ссылки из текста, — для «Ссылаются: N страниц» у них
    @Column({name: 'linked_page_ids', type: 'int', array: true, default: () => "'{}'"})
    linkedPageIds: number[];

    // Автосохранение редактора; публикация переносит его в страницу и очищает
    @Column({type: 'jsonb', nullable: true})
    draft: WikiDraft | null;

    @Column({name: 'draft_saved_at', type: 'timestamptz', nullable: true})
    draftSavedAt: Date | null;

    @Column({name: 'draft_by_id', type: 'int', nullable: true})
    draftById: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'draft_by_id'})
    draftBy: UserEntity | null;

    // Порядок среди страниц того же раздела
    @Column({type: 'int', default: 0})
    position: number;

    // Владелец отвечает за актуальность и правит страницу; при создании — автор
    @Column({name: 'owner_id', type: 'int', nullable: true})
    ownerId: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'owner_id'})
    owner: UserEntity | null;

    @Column({name: 'created_by_id', type: 'int', nullable: true})
    createdById: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'created_by_id'})
    createdBy: UserEntity | null;

    // Кто и когда последним менял название или текст — для «Недавних изменений». updatedAt сдвигают и закрепление, и отметки актуальности
    @Column({name: 'edited_by_id', type: 'int', nullable: true})
    editedById: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'edited_by_id'})
    editedBy: UserEntity | null;

    @Column({name: 'edited_at', type: 'timestamptz', default: () => 'now()'})
    editedAt: Date;

    // Номер опубликованной версии; 0 — ещё не публиковали
    @Column({type: 'int', default: 0})
    version: number;

    @Column({name: 'published_at', type: 'timestamptz', nullable: true})
    publishedAt: Date | null;

    // null — актуальность не перепроверяют
    @Column({name: 'review_interval_months', type: 'int', nullable: true})
    reviewIntervalMonths: number | null;

    @Column({name: 'reviewed_at', type: 'timestamptz', nullable: true})
    reviewedAt: Date | null;

    @Column({name: 'outdated_at', type: 'timestamptz', nullable: true})
    outdatedAt: Date | null;

    @Column({name: 'outdated_reason', type: 'text', nullable: true})
    outdatedReason: string | null;

    @Column({name: 'outdated_by_id', type: 'int', nullable: true})
    outdatedById: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'outdated_by_id'})
    outdatedBy: UserEntity | null;

    // Закреплённые — на главной вики, в порядке закрепления
    @Column({name: 'pinned_at', type: 'timestamptz', nullable: true})
    pinnedAt: Date | null;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;

    @UpdateDateColumn({name: 'updated_at', type: 'timestamptz'})
    updatedAt: Date;
}
