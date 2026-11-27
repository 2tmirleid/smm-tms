import {Column, Entity, JoinColumn, ManyToOne, OneToOne, PrimaryColumn, UpdateDateColumn} from "typeorm";
import {ProjectEntity} from "./project.entity.js";
import {UserEntity} from "./user.entity.js";

/**
 * Куда TMS запускает пайплайн автотестов: GitLab, проект в нём, ветка и pipeline trigger token.
 * Токен нужно отправлять в GitLab, поэтому он не хешируется, а шифруется (см. SecretBox)
 */
@Entity({name: 'gitlab_connections'})
export class GitlabConnectionEntity {
    @PrimaryColumn({name: 'project_id'})
    projectId: number;

    @OneToOne(() => ProjectEntity, {onDelete: 'CASCADE'})
    @JoinColumn({name: 'project_id'})
    project: ProjectEntity;

    // https://gitlab.company.ru — без /api/v4
    @Column({type: 'varchar', length: 500})
    url: string;

    // ID проекта в GitLab (1234) или путь (group/api-tests)
    @Column({name: 'gitlab_project', type: 'varchar', length: 255})
    gitlabProject: string;

    // Ветка или тег, на котором запускать
    @Column({type: 'varchar', length: 255})
    ref: string;

    @Column({name: 'trigger_token', type: 'text'})
    triggerToken: string;

    @Column({name: 'updated_by_id', type: 'int', nullable: true})
    updatedById: number | null;

    @ManyToOne(() => UserEntity, {onDelete: 'SET NULL'})
    @JoinColumn({name: 'updated_by_id'})
    updatedBy: UserEntity | null;

    @UpdateDateColumn({name: 'updated_at', type: 'timestamptz'})
    updatedAt: Date;
}
