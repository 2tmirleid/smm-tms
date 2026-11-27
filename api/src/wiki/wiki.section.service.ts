import {BadRequestException, Injectable, NotFoundException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {DataSource, IsNull, Repository} from "typeorm";
import type {AuthUser} from "../auth/auth.types.js";
import {WikiPageEntity} from "../entities/wiki.page.entity.js";
import {WikiSectionEntity} from "../entities/wiki.section.entity.js";
import {insertAt, nextPosition, savePositions} from "../utils/ordering.js";
import {CreateWikiSectionDto, WikiMoveDto, WikiSectionNameDto} from "./dto/wiki.section.dto.js";
import {WikiAccess} from "./wiki.access.js";

/** Разделы вики — как папки сценариев: вложенность, переименование, перетаскивание. Менять их может любой участник */
@Injectable()
export class WikiSectionService {
    constructor(
        @InjectRepository(WikiSectionEntity) private readonly sections: Repository<WikiSectionEntity>,
        private readonly dataSource: DataSource,
        private readonly access: WikiAccess,
    ) {}

    async list(key: string, user: AuthUser): Promise<WikiSectionEntity[]> {
        const project = await this.access.forView(key, user);
        return this.sections.find({where: {projectId: project.id}, order: {position: 'ASC', id: 'ASC'}});
    }

    async create(key: string, user: AuthUser, dto: CreateWikiSectionDto): Promise<WikiSectionEntity> {
        const project = await this.access.forWrite(key, user);
        const parentId = dto.parentId ?? null;
        if (parentId !== null) await this.access.section(project, parentId);

        const position = await nextPosition(this.dataSource.manager, WikiSectionEntity, ...siblingsOf(project.id, parentId));
        return this.sections.save(this.sections.create({projectId: project.id, parentId, name: dto.name, position}));
    }

    async rename(key: string, user: AuthUser, id: number, dto: WikiSectionNameDto): Promise<WikiSectionEntity> {
        const section = await this.access.section(await this.access.forWrite(key, user), id);
        section.name = dto.name;
        return this.sections.save(section);
    }

    async move(key: string, user: AuthUser, id: number, dto: WikiMoveDto): Promise<void> {
        const project = await this.access.forWrite(key, user);
        const all = await this.sections.find({where: {projectId: project.id}, order: {position: 'ASC', id: 'ASC'}});
        const section = findIn(all, id);
        const parentId = dto.sectionId ?? null;
        if (parentId !== null) {
            findIn(all, parentId);
            if (subtreeOf(all, id).includes(parentId)) throw new BadRequestException('Нельзя переместить раздел внутрь него самого');
        }

        const siblings = all.filter((sibling) => sibling.parentId === parentId).map((sibling) => sibling.id);
        await this.dataSource.transaction(async (manager) => {
            if (section.parentId !== parentId) await manager.update(WikiSectionEntity, id, {parentId});
            await savePositions(manager, WikiSectionEntity, insertAt(siblings, id, dto.position));
        });
    }

    /**
     * Удаляет только сам раздел: вложенные разделы и страницы поднимаются в родителя (в конец, в прежнем порядке).
     * Разделы меняет любой участник, а чужие страницы удалять ему нельзя — поэтому содержимое не пропадает
     */
    async remove(key: string, user: AuthUser, id: number): Promise<void> {
        const project = await this.access.forWrite(key, user);
        const section = await this.access.section(project, id);
        const parentId = section.parentId;

        await this.dataSource.transaction(async (manager) => {
            const order = {position: 'ASC', id: 'ASC'} as const;
            const [childSections, parentSections, childPages, parentPages] = await Promise.all([
                manager.find(WikiSectionEntity, {where: {projectId: project.id, parentId: id}, order}),
                manager.find(WikiSectionEntity, {where: {projectId: project.id, parentId: parentId ?? IsNull()}, order}),
                manager.find(WikiPageEntity, {where: {projectId: project.id, sectionId: id}, order}),
                manager.find(WikiPageEntity, {where: {projectId: project.id, sectionId: parentId ?? IsNull()}, order}),
            ]);
            if (childSections.length) {
                await manager.update(WikiSectionEntity, childSections.map((child) => child.id), {parentId});
                const ids = [...parentSections.filter((sibling) => sibling.id !== id), ...childSections].map((item) => item.id);
                await savePositions(manager, WikiSectionEntity, ids);
            }
            if (childPages.length) {
                await manager.update(WikiPageEntity, childPages.map((page) => page.id), {sectionId: parentId});
                await savePositions(manager, WikiPageEntity, [...parentPages, ...childPages].map((page) => page.id));
            }
            await manager.delete(WikiSectionEntity, id);
        });
    }
}

function findIn(sections: WikiSectionEntity[], id: number): WikiSectionEntity {
    const section = sections.find((candidate) => candidate.id === id);
    if (!section) throw new NotFoundException('Раздел не найден');
    return section;
}

/** Раздел и все вложенные в него на любой глубине */
function subtreeOf(sections: WikiSectionEntity[], rootId: number): number[] {
    const ids = [rootId];
    for (let i = 0; i < ids.length; i++) {
        ids.push(...sections.filter((section) => section.parentId === ids[i]).map((section) => section.id));
    }
    return ids;
}

export function siblingsOf(projectId: number, parentId: number | null, column = 'parentId'): [string, Record<string, unknown>] {
    return parentId === null
        ? [`item.projectId = :projectId AND item.${column} IS NULL`, {projectId}]
        : [`item.projectId = :projectId AND item.${column} = :parentId`, {projectId, parentId}];
}
