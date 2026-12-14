import {Check, Column, CreateDateColumn, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne, PrimaryGeneratedColumn, Unique, UpdateDateColumn} from "typeorm";
import {ProjectEntity} from "./project.entity.js";
import {UserEntity} from "./user.entity.js";

export enum TaskStatus { Open = 'open', Analysis = 'analysis', InProgress = 'in_progress', Review = 'review', Done = 'done' }
export enum TaskType { Task = 'task', Bug = 'bug' }
export enum TaskPriority { Low = 'low', Important = 'important', Critical = 'critical' }

@Entity({name: 'tasks'})
@Unique('tasks_project_number_key', ['projectId', 'number'])
@Check('tasks_status_check', "status IN ('open', 'analysis', 'in_progress', 'review', 'done')")
@Check('tasks_type_check', "type IN ('task', 'bug')")
@Check('tasks_priority_check', "priority IN ('low', 'important', 'critical')")
export class TaskEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({name: 'project_id'})
    projectId: number;

    @ManyToOne(() => ProjectEntity, {onDelete: 'CASCADE', nullable: false})
    @JoinColumn({name: 'project_id'})
    project: ProjectEntity;

    @Column()
    number: number;

    @Column({type: 'varchar', length: 500})
    title: string;

    @Column({type: 'varchar', length: 20, default: TaskStatus.Open})
    status: TaskStatus;

    @Column({type: 'varchar', length: 20, default: TaskType.Task})
    type: TaskType;

    @Column({type: 'varchar', length: 20, default: TaskPriority.Low})
    priority: TaskPriority;

    @Column({type: 'text', default: ''})
    description: string;

    @ManyToMany(() => UserEntity)
    @JoinTable({name: 'task_assignees', joinColumn: {name: 'task_id'}, inverseJoinColumn: {name: 'user_id'}})
    assignees: UserEntity[];

    @Column({name: 'author_id', type: 'int', nullable: true})
    authorId: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'author_id'})
    author: UserEntity | null;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;

    @UpdateDateColumn({name: 'updated_at', type: 'timestamptz'})
    updatedAt: Date;
}
