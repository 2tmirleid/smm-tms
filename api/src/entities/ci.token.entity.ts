import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn} from "typeorm";
import {ProjectEntity} from "./project.entity.js";
import {UserEntity} from "./user.entity.js";

/**
 * Токен проекта для GitLab CI: с ним раннер загружает результаты автотестов. Сам токен показывается один раз
 * при создании, храним только SHA-256 — утечка базы не даёт загружать результаты
 */
@Entity({name: 'ci_tokens'})
export class CiTokenEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Index()
    @Column({name: 'project_id'})
    projectId: number;

    @ManyToOne(() => ProjectEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'project_id'})
    project: ProjectEntity;

    // «ci-billing» — чтобы различать токены разных репозиториев
    @Column({type: 'varchar', length: 100})
    name: string;

    @Index({unique: true})
    @Column({name: 'token_hash', type: 'char', length: 64})
    tokenHash: string;

    // Последние символы токена — узнать его в списке, не показывая целиком
    @Column({type: 'varchar', length: 8})
    hint: string;

    @Column({name: 'created_by_id', type: 'int', nullable: true})
    createdById: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'created_by_id'})
    createdBy: UserEntity | null;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;

    @Column({name: 'last_used_at', type: 'timestamptz', nullable: true})
    lastUsedAt: Date | null;
}
