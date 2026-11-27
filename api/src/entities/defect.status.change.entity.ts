import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn} from "typeorm";
import {DefectEntity, DefectStatus} from "./defect.entity.js";
import {UserEntity} from "./user.entity.js";

/** Смена статуса дефекта: «История статусов» и события в ленте комментариев. Создание — from = null */
@Entity({name: 'defect_status_changes'})
export class DefectStatusChangeEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Index()
    @Column({name: 'defect_id'})
    defectId: number;

    @ManyToOne(() => DefectEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'defect_id'})
    defect: DefectEntity;

    @Column({name: 'from_status', type: 'enum', enum: DefectStatus, enumName: 'defect_status_enum', nullable: true})
    from: DefectStatus | null;

    @Column({name: 'to_status', type: 'enum', enum: DefectStatus, enumName: 'defect_status_enum'})
    to: DefectStatus;

    @Column({name: 'author_id', type: 'int', nullable: true})
    authorId: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'author_id'})
    author: UserEntity | null;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;
}
