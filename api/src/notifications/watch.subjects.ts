import {Injectable, NotFoundException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {Repository} from "typeorm";
import type {AuthUser} from "../auth/auth.types.js";
import {TaskEntity} from "../entities/task.entity.js";
import {DefectEntity} from "../entities/defect.entity.js";
import {SubjectKind} from "../entities/notification.entity.js";
import {WikiPageEntity} from "../entities/wiki.page.entity.js";
import {ProjectAccess} from "../projects/project.access.js";
import type {Subject} from "./watch.service.js";

/** Как объект называется в адресе: /projects/BILL/watches/scenarios/1042, …/defects/12, …/wiki-pages/57 */
export enum WatchKind {
    Tasks = 'tasks',
    Defects = 'defects',
    WikiPages = 'wiki-pages',
}

/** Объект для кнопки «Отслеживать» по адресу — с проверкой, что пользователь его видит */
@Injectable()
export class WatchSubjects {
    constructor(
        private readonly access: ProjectAccess,
        @InjectRepository(TaskEntity) private readonly tasks: Repository<TaskEntity>,
        @InjectRepository(DefectEntity) private readonly defects: Repository<DefectEntity>,
        @InjectRepository(WikiPageEntity) private readonly pages: Repository<WikiPageEntity>,
    ) {}

    async resolve(key: string, user: AuthUser, kind: WatchKind, ref: number): Promise<Subject> {
        if (kind === WatchKind.WikiPages) {
            const project = await this.access.getVisible(key, user);
            const page = await this.pages.findOneBy({projectId: project.id, id: ref});
            if (!page) throw new NotFoundException('Страница не найдена');
            return {kind: SubjectKind.WikiPage, id: page.id};
        }
        const project = await this.access.getViewable(key, user);
        if (kind === WatchKind.Tasks) {
            const task = await this.tasks.findOneBy({projectId: project.id, number: ref});
            if (!task) throw new NotFoundException('Задача не найдена');
            return {kind: SubjectKind.Task, id: task.id};
        }
        const defect = await this.defects.findOneBy({projectId: project.id, number: ref});
        if (!defect) throw new NotFoundException('Дефект не найден');
        return {kind: SubjectKind.Defect, id: defect.id};
    }
}
