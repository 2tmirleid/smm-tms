import {ForbiddenException, Injectable, NotFoundException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {Repository} from "typeorm";
import type {AuthUser} from "../auth/auth.types.js";
import {ProjectEntity} from "../entities/project.entity.js";
import {ProjectRole} from "../entities/project.member.entity.js";
import {UserRole} from "../entities/user.entity.js";

export const isAdmin = (user: AuthUser) => user.role === UserRole.Admin;

/**
 * Кто что может в проектах:
 * - видеть: админ — любой проект (и архивный), остальные — неархивные проекты, где они участники;
 *   «Участнику» (ProjectRole.Member) из проекта открыты только карточка, список участников и вики;
 * - управлять (данные проекта, участники, лид): админ и лид проекта;
 * - менять содержимое (сценарии, комментарии): админ и участники с нужной ролью, архивный проект — только чтение.
 */
@Injectable()
export class ProjectAccess {
    constructor(@InjectRepository(ProjectEntity) private readonly projects: Repository<ProjectEntity>) {}

    /**
     * Проект с участниками, видимый пользователю, — для карточки проекта, участников и вики.
     * 404, если его нет или он не виден — существование чужих проектов не раскрываем
     */
    async getVisible(key: string, user: AuthUser): Promise<ProjectEntity> {
        const project = await this.projects.findOne({
            where: {key: key.toUpperCase()},
            relations: {members: {user: true}},
        });
        if (!project || !canView(project, user)) throw new NotFoundException('Проект не найден');
        return project;
    }

    /** Проект целиком: сценарии, прогоны, тест-планы, дефекты, CI. 403 для «Участника» — ему открыта только вики */
    async getViewable(key: string, user: AuthUser): Promise<ProjectEntity> {
        const project = await this.getVisible(key, user);
        if (isWikiOnly(project, user)) throw new ForbiddenException('Участнику проекта доступна только вики');
        return project;
    }

    /** Проект, которым пользователь может управлять. 403, если проект виден, но прав нет */
    async getManageable(key: string, user: AuthUser): Promise<ProjectEntity> {
        const project = await this.getViewable(key, user);
        if (!hasRole(project, user, [ProjectRole.Lead])) {
            throw new ForbiddenException('Управлять проектом могут только его лид и администратор');
        }
        return project;
    }

    /** Проект, содержимое которого пользователь может менять. 403 для архивного проекта и для роли не из списка */
    async getWritable(key: string, user: AuthUser, roles: readonly ProjectRole[], deniedMessage: string): Promise<ProjectEntity> {
        return assertWritable(await this.getViewable(key, user), user, roles, deniedMessage);
    }

    /** То же для вики: её меняет и «Участник», если он в roles */
    async getWikiWritable(key: string, user: AuthUser, roles: readonly ProjectRole[], deniedMessage: string): Promise<ProjectEntity> {
        return assertWritable(await this.getVisible(key, user), user, roles, deniedMessage);
    }
}

function assertWritable(project: ProjectEntity, user: AuthUser, roles: readonly ProjectRole[], deniedMessage: string): ProjectEntity {
    if (project.archivedAt) throw new ForbiddenException('Проект в архиве — его можно только смотреть');
    if (!hasRole(project, user, roles)) throw new ForbiddenException(deniedMessage);
    return project;
}

/** Участник с доступом ко всему проекту, а не только к вики: его назначают владельцем и ревьюером сценария */
export function isProjectMember(project: ProjectEntity, userId: number): boolean {
    return project.members.some((member) => member.userId === userId && member.role !== ProjectRole.Member);
}

function isWikiOnly(project: ProjectEntity, user: AuthUser): boolean {
    return !isAdmin(user) && project.members.some((member) => member.userId === user.id && member.role === ProjectRole.Member);
}

/** Админ проходит любую проверку роли */
export function hasRole(project: ProjectEntity, user: AuthUser, roles: readonly ProjectRole[]): boolean {
    return isAdmin(user) || project.members.some((member) => member.userId === user.id && roles.includes(member.role));
}

function canView(project: ProjectEntity, user: AuthUser): boolean {
    if (isAdmin(user)) return true;
    return project.archivedAt === null && project.members.some((member) => member.userId === user.id);
}
