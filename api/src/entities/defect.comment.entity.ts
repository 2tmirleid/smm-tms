import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn} from "typeorm";
import {DefectEntity} from "./defect.entity.js";
import {UserEntity} from "./user.entity.js";

/** Комментарий к дефекту. Текст — Markdown */
@Entity({name: 'defect_comments'})
export class DefectCommentEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Index()
    @Column({name: 'defect_id'})
    defectId: number;

    @ManyToOne(() => DefectEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'defect_id'})
    defect: DefectEntity;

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
