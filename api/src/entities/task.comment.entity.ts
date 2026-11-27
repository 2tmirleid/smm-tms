import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn} from "typeorm";
import {TaskEntity} from "./task.entity.js";
import {UserEntity} from "./user.entity.js";

@Entity({name: 'task_comments'})
export class TaskCommentEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Index()
    @Column({name: 'task_id'})
    taskId: number;

    @ManyToOne(() => TaskEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'task_id'})
    task: TaskEntity;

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
