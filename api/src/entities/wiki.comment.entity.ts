import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn} from "typeorm";
import {UserEntity} from "./user.entity.js";
import {WikiPageEntity} from "./wiki.page.entity.js";

/** Комментарий к странице вики. Текст — Markdown, как в обсуждении сценария */
@Entity({name: 'wiki_comments'})
export class WikiCommentEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Index()
    @Column({name: 'page_id'})
    pageId: number;

    @ManyToOne(() => WikiPageEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'page_id'})
    page: WikiPageEntity;

    @Column({name: 'author_id', type: 'int', nullable: true})
    authorId: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'author_id'})
    author: UserEntity | null;

    @Column({type: 'text'})
    body: string;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;

    @UpdateDateColumn({name: 'updated_at', type: 'timestamptz'})
    updatedAt: Date;
}
