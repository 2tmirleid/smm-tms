import {Injectable, NotFoundException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {In, Repository} from "typeorm";
import type {FindOptionsWhere} from "typeorm";
import {AttachmentStore} from "../attachments/attachment.store.js";
import type {AttachmentOwner, AttachmentWithUrl} from "../attachments/attachment.store.js";
import type {AuthUser} from "../auth/auth.types.js";
import {AttachmentEntity} from "../entities/attachment.entity.js";
import {ProjectEntity} from "../entities/project.entity.js";
import type {WikiDoc} from "../entities/wiki.page.entity.js";
import {WikiTemplateEntity} from "../entities/wiki.template.entity.js";
import {CreateWikiTemplateDto, UpdateWikiTemplateDto} from "./dto/wiki.template.dto.js";
import {imageIdsOf, withImages} from "./wiki.content.js";
import {WikiAccess} from "./wiki.access.js";

export interface WikiTemplateDetails {
    template: WikiTemplateEntity;
    attachments: AttachmentWithUrl[];
}

/**
 * Шаблоны страниц вики (макет N4). Свои шаблоны не пишутся: лид делает шаблон из готовой страницы — это копия
 * её опубликованного текста с картинками. Создать страницу по шаблону может любой участник
 */
@Injectable()
export class WikiTemplateService {
    constructor(
        @InjectRepository(WikiTemplateEntity) private readonly templates: Repository<WikiTemplateEntity>,
        @InjectRepository(AttachmentEntity) private readonly attachments: Repository<AttachmentEntity>,
        private readonly access: WikiAccess,
        private readonly store: AttachmentStore,
    ) {}

    /** Чаще используемые — первыми */
    async list(key: string, user: AuthUser): Promise<WikiTemplateEntity[]> {
        const project = await this.access.forView(key, user);
        return this.templates.find({where: {projectId: project.id}, relations: {createdBy: true}, order: {usageCount: 'DESC', name: 'ASC'}});
    }

    async details(key: string, user: AuthUser, id: number): Promise<WikiTemplateDetails> {
        const project = await this.access.forView(key, user);
        return this.detailsOf((await this.template(project, id)).id);
    }

    /** Шаблон из страницы: её опубликованные название, текст и срок перепроверки; картинки — копиями */
    async createFromPage(key: string, user: AuthUser, pageId: number, dto: CreateWikiTemplateDto): Promise<WikiTemplateDetails> {
        const project = await this.access.forTemplates(key, user);
        const page = await this.access.page(project, pageId);
        const template = await this.templates.save(this.templates.create({
            projectId: project.id,
            name: dto.name,
            description: dto.description || null,
            icon: dto.icon,
            pageTitle: page.title,
            content: page.content,
            reviewIntervalMonths: page.reviewIntervalMonths,
            sourcePageId: page.id,
            createdById: user.id,
        }));
        const content = await this.copyImages(page.content, {wikiPageId: page.id}, {wikiTemplateId: template.id}, user.id);
        if (content !== page.content) await this.templates.update(template.id, {content});
        return this.detailsOf(template.id);
    }

    async update(key: string, user: AuthUser, id: number, dto: UpdateWikiTemplateDto): Promise<WikiTemplateDetails> {
        const template = await this.template(await this.access.forTemplates(key, user), id);
        if (dto.name !== undefined) template.name = dto.name;
        if (dto.description !== undefined) template.description = dto.description || null;
        if (dto.icon !== undefined) template.icon = dto.icon;
        await this.templates.save(template);
        return this.detailsOf(id);
    }

    /** Страницы, созданные по шаблону, остаются; файлы его картинок уходят с диска */
    async remove(key: string, user: AuthUser, id: number): Promise<void> {
        const template = await this.template(await this.access.forTemplates(key, user), id);
        const files = await this.attachments.find({where: {wikiTemplateId: template.id}, select: {storageName: true}});
        await this.templates.delete(template.id);
        await this.store.removeFiles(files.map((file) => file.storageName));
    }

    /** Текст для новой страницы по шаблону: картинки копируются ей во вложения; шаблон засчитывается как использованный */
    async contentForPage(template: WikiTemplateEntity, pageId: number, userId: number): Promise<WikiDoc> {
        const content = await this.copyImages(template.content, {wikiTemplateId: template.id}, {wikiPageId: pageId}, userId);
        await this.templates.increment({id: template.id}, 'usageCount', 1);
        return content;
    }

    async template(project: ProjectEntity, id: number): Promise<WikiTemplateEntity> {
        const template = await this.templates.findOneBy({projectId: project.id, id});
        if (!template) throw new NotFoundException('Шаблон не найден');
        return template;
    }

    /** Копирует картинки документа от одного владельца к другому; в документе — уже новые id. Картинок нет — тот же документ */
    private async copyImages(doc: WikiDoc, from: FindOptionsWhere<AttachmentEntity>, to: AttachmentOwner, userId: number): Promise<WikiDoc> {
        const ids = imageIdsOf(doc);
        if (!ids.length) return doc;
        const sources = await this.attachments.findBy({...from, id: In(ids)});
        const copies = new Map<number, number>();
        for (const source of sources) copies.set(source.id, (await this.store.copy(source, to, userId)).id);
        return withImages(doc, copies);
    }

    private async detailsOf(id: number): Promise<WikiTemplateDetails> {
        const [template, attachments] = await Promise.all([
            this.templates.findOneOrFail({where: {id}, relations: {createdBy: true}}),
            this.store.list({wikiTemplateId: id}),
        ]);
        return {template, attachments};
    }
}
