import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn} from "typeorm";
import {SubjectKind} from "./notification.entity.js";
import {UserEntity} from "./user.entity.js";

/**
 * Отслеживание объекта (сценарий, дефект, страница вики). Автор, владелец и комментаторы подписываются сами;
 * watching = false — человек отписался, и автоматическая подписка его больше не возвращает
 */
@Index(['subjectKind', 'subjectId'])
@Entity({name: 'watches'})
export class WatchEntity {
    @PrimaryColumn({name: 'user_id'})
    userId: number;

    @ManyToOne(() => UserEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'user_id'})
    user: UserEntity;

    @PrimaryColumn({name: 'subject_kind', type: 'varchar', length: 20})
    subjectKind: SubjectKind;

    @PrimaryColumn({name: 'subject_id', type: 'int'})
    subjectId: number;

    @Column({type: 'boolean'})
    watching: boolean;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;
}
