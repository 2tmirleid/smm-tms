import {Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn} from "typeorm";
import {UserEntity} from "./user.entity.js";

/**
 * Сессия входа. Refresh-токен клиента имеет вид `<id>.<secret>`, в БД хранится только SHA-256 от secret.
 */
@Entity({name: 'refresh_sessions'})
export class RefreshSessionEntity {
    // Генерируется в коде (randomUUID): не нужно расширение uuid-ossp в БД
    @PrimaryColumn({type: 'uuid'})
    id: string;

    @Index()
    @ManyToOne(() => UserEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'user_id'})
    user: UserEntity;

    @Column({name: 'token_hash', type: 'char', length: 64})
    tokenHash: string;

    // Предыдущий токен ещё действует короткое время после ротации — см. SessionService
    @Column({name: 'previous_token_hash', type: 'char', length: 64, nullable: true})
    previousTokenHash: string | null;

    @Column({name: 'rotated_at', type: 'timestamptz', nullable: true})
    rotatedAt: Date | null;

    @Column({name: 'remember_me', type: 'boolean'})
    rememberMe: boolean;

    @Column({name: 'expires_at', type: 'timestamptz'})
    expiresAt: Date;

    @CreateDateColumn({name: 'created_at', type: 'timestamptz'})
    createdAt: Date;
}
