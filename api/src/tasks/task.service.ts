import {BadRequestException, ForbiddenException, Injectable, NotFoundException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {DataSource, In, Repository} from "typeorm";
import {AttachmentDto} from "../attachments/attachment.dto.js";
import {AttachmentStore, type UploadedAttachment} from "../attachments/attachment.store.js";
import type {AuthUser} from "../auth/auth.types.js";
import {PROJECT_ROLES, ProjectRole} from "../entities/project.member.entity.js";
import type {ProjectEntity} from "../entities/project.entity.js";
import {TaskCommentEntity} from "../entities/task.comment.entity.js";
import {TaskEntity} from "../entities/task.entity.js";
import {hasRole, ProjectAccess} from "../projects/project.access.js";
import {summaryOf, UserSummaryDto} from "../users/dto/user.summary.dto.js";
import {NotificationEvents} from "../notifications/notification.events.js";
import {NotificationType, SubjectKind} from "../entities/notification.entity.js";
import {CommentDto} from "../utils/comment.dto.js";
import {CreateTaskDto, UpdateTaskDto} from "./task.dto.js";

const taskView = (task: TaskEntity) => ({
    number: task.number, title: task.title, status: task.status, type: task.type, priority: task.priority,
    description: task.description, author: summaryOf(task.author), assignees: task.assignees.map((user) => UserSummaryDto.from(user)),
    createdAt: task.createdAt, updatedAt: task.updatedAt,
});

@Injectable()
export class TaskService {
    constructor(
        @InjectRepository(TaskEntity) private readonly tasks: Repository<TaskEntity>,
        @InjectRepository(TaskCommentEntity) private readonly comments: Repository<TaskCommentEntity>,
        private readonly db: DataSource,
        private readonly access: ProjectAccess,
        private readonly files: AttachmentStore,
        private readonly events: NotificationEvents,
    ) {}

    async list(key: string, user: AuthUser) {
        const project = await this.access.getViewable(key, user);
        const rows = await this.tasks.find({
            where: {projectId: project.id}, relations: {author: true, assignees: true}, order: {number: 'DESC'},
        });
        return rows.map(taskView);
    }

    async get(key: string, user: AuthUser, number: number) {
        return this.details((await this.access.getViewable(key, user)).id, number);
    }

    async create(key: string, user: AuthUser, dto: CreateTaskDto) {
        const project = await this.writable(key, user);
        const {assigneeIds, ...fields} = dto;
        const assignees = this.assignees(project, assigneeIds ?? []);
        const number = await this.db.transaction(async (manager) => {
            const [counter] = await manager.query<{number: number}[]>(
                'WITH next AS (UPDATE projects SET task_seq = task_seq + 1 WHERE id = $1 RETURNING task_seq) SELECT task_seq AS number FROM next',
                [project.id],
            );
            if (!counter) throw new NotFoundException('Проект не найден');
            await manager.save(manager.create(TaskEntity, {
                ...fields, number: counter.number, projectId: project.id, authorId: user.id, assignees,
            }));
            return counter.number;
        });
        return this.details(project.id, number);
    }

    async update(key: string, user: AuthUser, number: number, dto: UpdateTaskDto) {
        const project = await this.writable(key, user);
        const {assigneeIds, ...fields} = dto;
        const assignees = assigneeIds === undefined ? undefined : this.assignees(project, assigneeIds);
        await this.db.transaction(async (manager) => {
            const task = await manager.findOne(TaskEntity, {
                where: {projectId: project.id, number}, lock: {mode: 'pessimistic_write'},
            });
            if (!task) throw new NotFoundException('Задача не найдена');
            await manager.save(manager.merge(TaskEntity, task, {...fields, assignees, updatedAt: new Date()}));
        });
        return this.details(project.id, number);
    }

    async link(key: string, user: AuthUser, number: number, other: number, add: boolean) {
        const project = await this.writable(key, user);
        if (number === other) throw new BadRequestException('Задачу нельзя связать с самой собой');
        const [first, second] = [Math.min(number, other), Math.max(number, other)];
        await this.db.transaction(async (manager) => {
            if (await manager.countBy(TaskEntity, {projectId: project.id, number: In([first, second])}) !== 2) {
                throw new NotFoundException('Задача не найдена');
            }
            const changed = await manager.query<object[]>(add
                ? `WITH changed AS (INSERT INTO task_links (project_id, first_number, second_number)
                   VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING 1) SELECT * FROM changed`
                : `WITH changed AS (DELETE FROM task_links WHERE project_id = $1 AND first_number = $2 AND second_number = $3
                   RETURNING 1) SELECT * FROM changed`,
                [project.id, first, second]);
            if (changed.length) {
                await manager.update(TaskEntity, {projectId: project.id, number: In([first, second])}, {updatedAt: new Date()});
            }
        });
        return this.details(project.id, number);
    }

    async listAttachments(key: string, user: AuthUser, number: number) {
        const taskId = await this.taskId((await this.access.getViewable(key, user)).id, number);
        return (await this.files.list({taskId})).map((file) => AttachmentDto.from(file));
    }

    async upload(key: string, user: AuthUser, number: number, file: UploadedAttachment | undefined) {
        return AttachmentDto.from(await this.files.save(file, user.id, async () => ({
            taskId: await this.taskId((await this.writable(key, user)).id, number),
        })));
    }

    async removeAttachment(key: string, user: AuthUser, number: number, id: number) {
        const taskId = await this.taskId((await this.writable(key, user)).id, number);
        await this.files.remove({id, taskId});
    }

    async listComments(key: string, user: AuthUser, number: number) {
        const taskId = await this.taskId((await this.access.getViewable(key, user)).id, number);
        return (await this.comments.find({
            where: {taskId}, relations: {author: true}, order: {createdAt: 'ASC', id: 'ASC'},
        })).map((comment) => CommentDto.from(comment));
    }

    async addComment(key: string, user: AuthUser, number: number, body: string) {
        const project = await this.writable(key, user);
        const task = await this.tasks.findOne({
            where: {projectId: project.id, number}, relations: {assignees: true},
        });
        if (!task) throw new NotFoundException('Задача не найдена');
        const taskId = task.id;
        const comment = await this.comments.save(this.comments.create({taskId, authorId: user.id, body}));
        await this.events.commented(project, {
            subject: {kind: SubjectKind.Task, id: taskId},
            type: NotificationType.TaskComment,
            data: {number, title: task.title},
            participants: [task.authorId, ...task.assignees.map(({id}) => id)],
        }, body, user.id);
        return this.comment(taskId, comment.id);
    }

    async editComment(key: string, user: AuthUser, number: number, id: number, body: string) {
        const taskId = await this.taskId((await this.writable(key, user)).id, number);
        const comment = await this.comment(taskId, id);
        if (comment.author?.id !== user.id) throw new ForbiddenException('Изменить можно только свой комментарий');
        await this.comments.update({id, taskId, authorId: user.id}, {body});
        return this.comment(taskId, id);
    }

    async removeComment(key: string, user: AuthUser, number: number, id: number) {
        const project = await this.writable(key, user);
        const taskId = await this.taskId(project.id, number);
        const comment = await this.comment(taskId, id);
        if (comment.author?.id !== user.id && !hasRole(project, user, [ProjectRole.Lead])) {
            throw new ForbiddenException('Чужие комментарии удаляют только лид и администратор');
        }
        await this.comments.delete({id, taskId});
    }

    private writable(key: string, user: AuthUser) {
        return this.access.getWritable(key, user, PROJECT_ROLES, 'Нет доступа к изменению задач проекта');
    }

    private assignees(project: ProjectEntity, ids: number[]) {
        const users = project.members.filter(({user, role}) => user.active && role !== ProjectRole.Member && ids.includes(user.id)).map(({user}) => user);
        if (users.length !== ids.length) throw new BadRequestException('Исполнитель должен быть активным участником с доступом к задачам проекта');
        return users;
    }

    private async taskId(projectId: number, number: number): Promise<number> {
        const task = await this.tasks.findOne({select: {id: true}, where: {projectId, number}});
        if (!task) throw new NotFoundException('Задача не найдена');
        return task.id;
    }

    private async comment(taskId: number, id: number) {
        const comment = await this.comments.findOne({where: {taskId, id}, relations: {author: true}});
        if (!comment) throw new NotFoundException('Комментарий не найден');
        return CommentDto.from(comment);
    }

    private async details(projectId: number, number: number) {
        const task = await this.tasks.findOne({where: {projectId, number}, relations: {author: true, assignees: true}});
        if (!task) throw new NotFoundException('Задача не найдена');
        const links = await this.db.query<{number: number; title: string}[]>(
            `SELECT task.number, task.title FROM task_links link
             JOIN tasks task ON task.project_id = link.project_id
               AND task.number = CASE WHEN link.first_number = $2 THEN link.second_number ELSE link.first_number END
             WHERE link.project_id = $1 AND (link.first_number = $2 OR link.second_number = $2)
             ORDER BY task.number`,
            [projectId, number],
        );
        return {...taskView(task), links};
    }
}
