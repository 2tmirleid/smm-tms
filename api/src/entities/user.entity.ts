import {Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn} from "typeorm";

export enum UserRole {
    Admin = 'admin',
    User = 'user',
}

@Entity({name: 'users'})
export class UserEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({
        nullable: false,
        unique: true,
        type: 'varchar',
        length: 255,
    })
    email: string;

    @Column({
        nullable: false,
        type: 'varchar',
        length: 255,
    })
    password: string;

    @Column({
        nullable: true,
        unique: true,
        type: 'varchar',
        length: 255,
    })
    username?: string | null;

    @Column({
        nullable: true,
        type: 'varchar',
        length: 255,
    })
    name: string | null;

    @Column({
        nullable: true,
        type: 'varchar',
        length: 255,
    })
    surname: string | null;

    @Column({
        nullable: true,
        type: 'varchar',
        length: 255,
    })
    position: string | null;

    @Column({
        nullable: true,
        type: 'varchar',
        length: 255,
    })
    department: string | null;

    @Column({
        nullable: true,
        type: 'varchar',
        length: 255,
    })
    team: string | null;

    // Имя файла в UPLOAD_DIR/avatars, URL собирает UserDto
    @Column({
        nullable: true,
        type: 'varchar',
        length: 255,
    })
    avatar: string | null;

    @Column({
        nullable: false,
        type: 'enum',
        enum: UserRole,
        default: UserRole.User,
    })
    role: UserRole;

    @Column({
        nullable: false,
        type: 'boolean',
        default: true
    })
    active: boolean;

    /** Когда человек последний раз открывал список уведомлений: новее — красная точка на колокольчике */
    @Column({
        name: 'notifications_seen_at',
        type: 'timestamptz',
        nullable: true,
    })
    notificationsSeenAt: Date | null;

    @CreateDateColumn({
        name: 'created_at',
        type: 'timestamptz',
    })
    createdAt: Date;

    @UpdateDateColumn({
        name: 'updated_at',
        type: 'timestamptz',
    })
    updatedAt: Date;
}