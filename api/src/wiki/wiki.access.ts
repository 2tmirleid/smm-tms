import {BadRequestException, ForbiddenException, Injectable, NotFoundException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {Repository} from "typeorm";
import type {AuthUser} from "../auth/auth.types.js";
import {ProjectEntity} from "../entities/project.entity.js";
import {ProjectRole} from "../entities/project.member.entity.js";
import {WikiPageEntity} from "../entities/wiki.page.entity.js";
import {WikiSectionEntity} from "../entities/wiki.section.entity.js";
import {hasRole, ProjectAccess} from "../projects/project.access.js";

const MEMBERS = Object.values(ProjectRole);

/**
 * Права на вики (админ может всё):
 * - смотреть — все, кто видит проект, в том числе «Участник», которому в проекте открыта только вики;
 * - создавать страницы, создавать и менять разделы, переносить страницы, комментировать, отмечать устаревшее — все участники;
 * - править и удалять страницу, подтверждать её актуальность — её автор, владелец, лид;
 * - закреплять страницы, делать из них шаблоны, менять и удалять шаблоны — лид;
 * - создавать страницы по шаблону — все участники.
 */
@Injectable()
export class WikiAccess {
    constructor(
        private readonly projects: ProjectAccess,
        @InjectRepository(WikiPageEntity) private readonly pages: Repository<WikiPageEntity>,
        @InjectRepository(WikiSectionEntity) private readonly sections: Repository<WikiSectionEntity>,
    ) {}

    forView(key: string, user: AuthUser): Promise<ProjectEntity> {
        return this.projects.getVisible(key, user);
    }

    forWrite(key: string, user: AuthUser): Promise<ProjectEntity> {
        return this.projects.getWikiWritable(key, user, MEMBERS, 'Менять вики могут только участники проекта');
    }

    forPin(key: string, user: AuthUser): Promise<ProjectEntity> {
        return this.projects.getWikiWritable(key, user, [ProjectRole.Lead], 'Закреплять страницы могут только лид проекта и администратор');
    }

    forTemplates(key: string, user: AuthUser): Promise<ProjectEntity> {
        return this.projects.getWikiWritable(key, user, [ProjectRole.Lead], 'Шаблоны делают и меняют только лид проекта и администратор');
    }

    canEdit(project: ProjectEntity, user: AuthUser, page: WikiPageEntity): boolean {
        return page.createdById === user.id || page.ownerId === user.id || hasRole(project, user, [ProjectRole.Lead]);
    }

    assertEdit(project: ProjectEntity, user: AuthUser, page: WikiPageEntity): void {
        if (!this.canEdit(project, user, page)) {
            throw new ForbiddenException('Править страницу могут её автор, владелец, лид проекта и администратор');
        }
    }

    /** Страница, которую пользователь может править, — с её проектом */
    async editablePage(key: string, user: AuthUser, id: number): Promise<{project: ProjectEntity; page: WikiPageEntity}> {
        const project = await this.forWrite(key, user);
        const page = await this.page(project, id);
        this.assertEdit(project, user, page);
        return {project, page};
    }

    canModerate(project: ProjectEntity, user: AuthUser): boolean {
        return hasRole(project, user, [ProjectRole.Lead]);
    }

    isMember(project: ProjectEntity, userId: number): boolean {
        return project.members.some((member) => member.userId === userId);
    }

    /**
     * Новый владелец — участник проекта. Прежний остаётся, даже если не участник: страницу мог создать
     * админ системы, и правка параметров не должна из-за этого падать
     */
    assertOwner(project: ProjectEntity, page: WikiPageEntity, ownerId: number | null): void {
        if (ownerId === null || ownerId === page.ownerId || this.isMember(project, ownerId)) return;
        throw new BadRequestException('Владельцем может быть только участник проекта');
    }

    async page(project: ProjectEntity, id: number): Promise<WikiPageEntity> {
        const page = await this.pages.findOneBy({projectId: project.id, id});
        if (!page) throw new NotFoundException('Страница не найдена');
        return page;
    }

    async section(project: ProjectEntity, id: number): Promise<WikiSectionEntity> {
        const section = await this.sections.findOneBy({projectId: project.id, id});
        if (!section) throw new NotFoundException('Раздел не найден');
        return section;
    }
}
