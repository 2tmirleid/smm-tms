import {Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique} from "typeorm";
import {UserEntity} from "./user.entity.js";
import type {WikiDoc} from "./wiki.page.entity.js";
import {WikiPageEntity} from "./wiki.page.entity.js";

/** Опубликованная версия страницы вики: название и текст на момент публикации — для «Истории версий» */
@Entity({name: 'wiki_page_versions'})
@Unique(['pageId', 'version'])
export class WikiPageVersionEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({name: 'page_id'})
    pageId: number;

    @ManyToOne(() => WikiPageEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'page_id'})
    page: WikiPageEntity;

    @Column({type: 'int'})
    version: number;

    @Column({type: 'varchar', length: 255})
    title: string;

    @Column({type: 'jsonb'})
    content: WikiDoc;

    @Column({name: 'change_note', type: 'text', nullable: true})
    changeNote: string | null;

    @Column({name: 'author_id', type: 'int', nullable: true})
    authorId: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'author_id'})
    author: UserEntity | null;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;
}
