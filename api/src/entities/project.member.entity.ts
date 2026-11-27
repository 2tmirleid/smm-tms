import {CreateDateColumn, Column, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn} from "typeorm";
import type {Relation} from "typeorm";
import {ProjectEntity} from "./project.entity.js";
import {UserEntity} from "./user.entity.js";

export enum ProjectRole {
    Lead = 'lead',
    Qa = 'qa',
    Aqa = 'aqa',
    Analyst = 'analyst',
    /** «Участник»: видит и ведёт только вики проекта */
    Member = 'member',
}

/** Роли с доступом ко всему проекту — у «Участника» доступ только к вики */
export const PROJECT_ROLES = [ProjectRole.Lead, ProjectRole.Qa, ProjectRole.Aqa, ProjectRole.Analyst] as const;

/** Роли, которые назначаются обычным добавлением; лид назначается только передачей лидерства */
export const MEMBER_ROLES = [ProjectRole.Qa, ProjectRole.Aqa, ProjectRole.Analyst, ProjectRole.Member] as const;

// В проекте ровно один лид: «не больше одного» держит частичный уникальный индекс, «не меньше» — ProjectMemberService
@Index('UQ_project_members_one_lead', ['projectId'], {unique: true, where: `"role" = 'lead'`})
@Entity({name: 'project_members'})
export class ProjectMemberEntity {
    @PrimaryColumn({name: 'project_id'})
    projectId: number;

    @Index()
    @PrimaryColumn({name: 'user_id'})
    userId: number;

    // Relation<> — из-за взаимного импорта с ProjectEntity: без обёртки ESM падает на обращении к ещё не загруженному классу
    @ManyToOne(() => ProjectEntity, (project) => project.members, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'project_id'})
    project: Relation<ProjectEntity>;

    @ManyToOne(() => UserEntity, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'user_id'})
    user: UserEntity;

    @Column({
        nullable: false,
        type: 'enum',
        enum: ProjectRole,
    })
    role: ProjectRole;

    @CreateDateColumn({
        name: 'joined_at',
        type: 'timestamptz',
    })
    joinedAt: Date;
}
