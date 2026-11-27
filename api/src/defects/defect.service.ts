import {Injectable, NotFoundException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {DataSource, EntityManager, Repository} from "typeorm";
import {AttachmentStore} from "../attachments/attachment.store.js";
import type {AttachmentWithUrl, UploadedAttachment} from "../attachments/attachment.store.js";
import type {AuthUser} from "../auth/auth.types.js";
import {AttachmentEntity} from "../entities/attachment.entity.js";
import {DefectEntity} from "../entities/defect.entity.js";
import {DefectStatusChangeEntity} from "../entities/defect.status.change.entity.js";
import {ProjectEntity} from "../entities/project.entity.js";
import {ProjectRole} from "../entities/project.member.entity.js";
import {ProjectAccess} from "../projects/project.access.js";
import {NotificationEvents} from "../notifications/notification.events.js";
import {NotificationService} from "../notifications/notification.service.js";
import {SubjectKind} from "../entities/notification.entity.js";
import {textOrNull} from "../utils/content.js";
import {CreateDefectDto, UpdateDefectDto} from "./dto/defect.input.dto.js";

/** Заводят и меняют дефекты лид, QA и AQA; аналитик только смотрит и комментирует */
export const DEFECT_EDITORS = [ProjectRole.Lead, ProjectRole.Qa, ProjectRole.Aqa];

/** Дефект для списка с автором */
export interface DefectSummary {
    defect: DefectEntity;
}

export interface DefectDetails extends DefectSummary {
    statusChanges: DefectStatusChangeEntity[];
    attachments: AttachmentWithUrl[];
}

@Injectable()
export class DefectService {
    constructor(
        @InjectRepository(DefectEntity) private readonly defects: Repository<DefectEntity>,
        @InjectRepository(DefectStatusChangeEntity) private readonly statusChanges: Repository<DefectStatusChangeEntity>,
        @InjectRepository(AttachmentEntity) private readonly attachments: Repository<AttachmentEntity>,
        private readonly dataSource: DataSource,
        private readonly access: ProjectAccess,
        private readonly events: NotificationEvents,
        private readonly notifications: NotificationService,
        private readonly store: AttachmentStore,
    ) {}

    /** Дефекты проекта от новых к старым */
    async list(key: string, user: AuthUser): Promise<DefectSummary[]> {
        return this.listIn(await this.access.getViewable(key, user));
    }

    /** То же для проекта, доступ к которому уже проверен: живой блок дефектов в вики */
    async listIn(project: ProjectEntity): Promise<DefectSummary[]> {
        const query = this.defects.createQueryBuilder('defect')
            .leftJoinAndSelect('defect.createdBy', 'createdBy')
            .where('defect.projectId = :projectId', {projectId: project.id})
            .orderBy('defect.number', 'DESC');
        return (await query.getMany()).map((defect) => ({defect}));
    }

    async findOne(key: string, user: AuthUser, number: number): Promise<DefectDetails> {
        const project = await this.access.getViewable(key, user);
        return this.details(project, number);
    }

    /** Дефект проекта, доступ к которому уже проверен: карточка дефекта в вики */
    findIn(project: ProjectEntity, number: number): Promise<DefectDetails> {
        return this.details(project, number);
    }

    /** Новый дефект с начальной записью в истории статусов */
    async create(key: string, user: AuthUser, dto: CreateDefectDto): Promise<DefectDetails> {
        const project = await this.editable(key, user);

        const defect = await this.dataSource.transaction(async (manager) => {
            const saved = await manager.save(manager.create(DefectEntity, {
                ...fieldsOf(dto),
                projectId: project.id,
                number: await this.nextNumber(manager, project.id),
                createdById: user.id,
            }));
            await manager.insert(DefectStatusChangeEntity, {defectId: saved.id, from: null, to: saved.status, authorId: user.id});
            return saved;
        });
        await this.events.defectCreated(project, defect, user.id);
        return this.details(project, defect.number);
    }

    /** Правка полей; смена статуса записывается в историю */
    async update(key: string, user: AuthUser, number: number, dto: UpdateDefectDto): Promise<DefectDetails> {
        const project = await this.editable(key, user);
        const defect = await this.defect(project, number);
        const previous = defect.status;

        await this.dataSource.transaction(async (manager) => {
            await manager.save(manager.merge(DefectEntity, defect, fieldsOf(dto)));
            if (defect.status !== previous) {
                await manager.insert(DefectStatusChangeEntity, {defectId: defect.id, from: previous, to: defect.status, authorId: user.id});
            }
        });
        if (defect.status !== previous) await this.events.defectStatusChanged(project, defect, previous, user.id);
        return this.details(project, number);
    }

    /** Удаление — лиду и админу; строки уходят каскадом, файлы вложений — с диска */
    async remove(key: string, user: AuthUser, number: number): Promise<void> {
        const project = await this.access.getWritable(key, user, [ProjectRole.Lead], 'Удалять дефекты могут только лид проекта и администратор');
        const defect = await this.defect(project, number);
        const files = await this.attachments.find({where: {defectId: defect.id}, select: {storageName: true}});
        await this.defects.delete(defect.id);
        await this.store.removeFiles(files.map((file) => file.storageName));
        await this.notifications.forget(SubjectKind.Defect, [defect.id]);
    }

    uploadAttachment(key: string, user: AuthUser, number: number, file: UploadedAttachment | undefined): Promise<AttachmentWithUrl> {
        return this.store.save(file, user.id, async () => ({defectId: (await this.defect(await this.editable(key, user), number)).id}));
    }

    async removeAttachment(key: string, user: AuthUser, number: number, id: number): Promise<void> {
        const defect = await this.defect(await this.editable(key, user), number);
        await this.store.remove({id, defectId: defect.id});
    }

    /** Дефект проекта по номеру (12 из BUG-12) */
    async defect(project: ProjectEntity, number: number): Promise<DefectEntity> {
        const defect = await this.defects.findOneBy({projectId: project.id, number});
        if (!defect) throw new NotFoundException('Дефект не найден');
        return defect;
    }

    private editable(key: string, user: AuthUser): Promise<ProjectEntity> {
        return this.access.getWritable(key, user, DEFECT_EDITORS, 'Заводить и менять дефекты могут лид, QA и AQA проекта');
    }

    private async details(project: ProjectEntity, number: number): Promise<DefectDetails> {
        const defect = await this.defects.findOne({where: {projectId: project.id, number}, relations: {createdBy: true}});
        if (!defect) throw new NotFoundException('Дефект не найден');
        const [statusChanges, attachments] = await Promise.all([
            this.statusChanges.find({where: {defectId: defect.id}, relations: {author: true}, order: {createdAt: 'ASC', id: 'ASC'}}),
            this.store.list({defectId: defect.id}),
        ]);
        return {defect, statusChanges, attachments};
    }

    private async nextNumber(manager: EntityManager, projectId: number): Promise<number> {
        // Для UPDATE ... RETURNING драйвер Postgres в TypeORM отдаёт [строки, число затронутых]
        const [[row]] = await manager.query<[[{defect_seq: number}], number]>(
            'UPDATE projects SET defect_seq = defect_seq + 1 WHERE id = $1 RETURNING defect_seq',
            [projectId],
        );
        return row.defect_seq;
    }
}

/** Поля из запроса в хранимом виде; не переданные — не трогаем, пустой текст необязательных полей храним как null */
function fieldsOf(dto: UpdateDefectDto): Partial<DefectEntity> {
    const fields: Partial<DefectEntity> = {};
    if (dto.title !== undefined) fields.title = dto.title;
    if (dto.preconditions !== undefined) fields.preconditions = textOrNull(dto.preconditions);
    if (dto.steps !== undefined) fields.steps = dto.steps;
    if (dto.actualResult !== undefined) fields.actualResult = dto.actualResult;
    if (dto.expectedResult !== undefined) fields.expectedResult = dto.expectedResult;
    if (dto.severity !== undefined) fields.severity = dto.severity;
    if (dto.status !== undefined) fields.status = dto.status;
    if (dto.build !== undefined) fields.build = dto.build;
    if (dto.stand !== undefined) fields.stand = textOrNull(dto.stand);
    return fields;
}
