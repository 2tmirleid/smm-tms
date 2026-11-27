import {Column, Entity, JoinColumn, ManyToOne, PrimaryColumn, UpdateDateColumn} from "typeorm";
import {UserEntity} from "./user.entity.js";

/** Источник, к которому агент документации ходит от имени пользователя */
export enum AgentSource {
    Jira = 'jira',
    Confluence = 'confluence',
}

/**
 * Логин Jira или Confluence для агента документации («Запомнить» в окне логинов на странице «Агент»).
 * Пароль — зашифрованный SecretBox: агенту его отдаёт браузер владельца, поэтому хранить хеш нельзя
 */
@Entity({name: 'agent_credentials'})
export class AgentCredentialEntity {
    @PrimaryColumn({name: 'user_id'})
    userId: number;

    @ManyToOne(() => UserEntity, {nullable: false, onDelete: 'CASCADE'})
    @JoinColumn({name: 'user_id'})
    user: UserEntity;

    @PrimaryColumn({type: 'varchar', length: 20})
    source: AgentSource;

    @Column({type: 'varchar', length: 255})
    username: string;

    @Column({name: 'password_sealed', type: 'text'})
    passwordSealed: string;

    @UpdateDateColumn({name: 'updated_at', type: 'timestamptz'})
    updatedAt: Date;
}
