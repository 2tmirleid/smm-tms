import {BadRequestException, ConflictException, Injectable, NotFoundException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {DataSource, Repository} from "typeorm";
import type {AuthUser} from "../auth/auth.types.js";
import {ProjectEntity} from "../entities/project.entity.js";
import {ProjectMemberEntity, ProjectRole} from "../entities/project.member.entity.js";
import {UserEntity} from "../entities/user.entity.js";
import {escapeLike} from "../utils/sql.js";
import {AddMemberDto, TransferLeadDto} from "./dto/member.dto.js";
import {ProjectAccess} from "./project.access.js";
import {NotificationEvents} from "../notifications/notification.events.js";

const CANDIDATES_LIMIT = 20;

@Injectable()
export class ProjectMemberService {
    constructor(
        @InjectRepository(ProjectMemberEntity) private readonly members: Repository<ProjectMemberEntity>,
        @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
        private readonly dataSource: DataSource,
        private readonly access: ProjectAccess,
        private readonly events: NotificationEvents,
    ) {}

    /** Участники: лид первым, дальше по фамилии */
    async list(key: string, user: AuthUser): Promise<ProjectMemberEntity[]> {
        const project = await this.access.getVisible(key, user);
        return sortMembers(project.members);
    }

    /** Активные пользователи, которых ещё нет в проекте — для добавления */
    async candidates(key: string, user: AuthUser, search?: string): Promise<UserEntity[]> {
        const project = await this.access.getManageable(key, user);
        const query = this.users.createQueryBuilder('user')
            .where('user.active = true')
            .andWhere(
                'NOT EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = :projectId AND pm.user_id = user.id)',
                {projectId: project.id},
            )
            .orderBy('user.surname', 'ASC')
            .addOrderBy('user.name', 'ASC')
            .addOrderBy('user.email', 'ASC')
            .limit(CANDIDATES_LIMIT);

        const term = search?.trim();
        if (term) {
            query.andWhere(
                '(user.name ILIKE :term OR user.surname ILIKE :term OR user.email ILIKE :term OR user.username ILIKE :term)',
                {term: `%${escapeLike(term)}%`},
            );
        }
        return query.getMany();
    }

    async add(key: string, user: AuthUser, dto: AddMemberDto): Promise<ProjectMemberEntity> {
        const project = await this.access.getManageable(key, user);
        if (project.members.some((member) => member.userId === dto.userId)) {
            throw new ConflictException('Пользователь уже в проекте');
        }

        const newcomer = await this.users.findOneBy({id: dto.userId});
        if (!newcomer) throw new NotFoundException('Пользователь не найден');
        if (!newcomer.active) throw new BadRequestException('Нельзя добавить заблокированного пользователя');

        const member = await this.members.save(this.members.create({projectId: project.id, userId: newcomer.id, role: dto.role}));
        member.user = newcomer;
        project.members.push(member);
        await this.events.memberRole(project, member.userId, member.role, true, user.id);
        return member;
    }

    async updateRole(key: string, user: AuthUser, userId: number, role: ProjectRole): Promise<ProjectMemberEntity> {
        const project = await this.access.getManageable(key, user);
        const member = getMember(project, userId);
        if (member.role === ProjectRole.Lead) {
            throw new BadRequestException('Роль лида меняется только передачей лидерства');
        }

        await this.members.update({projectId: project.id, userId}, {role});
        const changed = member.role !== role;
        member.role = role;
        if (changed) await this.events.memberRole(project, userId, role, false, user.id);
        return member;
    }

    async remove(key: string, user: AuthUser, userId: number): Promise<void> {
        const project = await this.access.getManageable(key, user);
        const member = getMember(project, userId);
        if (member.role === ProjectRole.Lead) {
            throw new BadRequestException('Нельзя убрать лида — сначала передайте лидерство другому участнику');
        }

        await this.members.delete({projectId: project.id, userId});
    }

    /** Лид в проекте ровно один: новый лид получает роль, прежний — указанную в запросе */
    async transferLead(key: string, user: AuthUser, dto: TransferLeadDto): Promise<ProjectMemberEntity[]> {
        const project = await this.access.getManageable(key, user);
        const target = getMember(project, dto.userId);
        if (target.role === ProjectRole.Lead) throw new BadRequestException('Этот участник уже лид');
        if (!target.user.active) throw new BadRequestException('Нельзя назначить лидом заблокированного пользователя');

        const current = project.members.find((member) => member.role === ProjectRole.Lead);
        await this.dataSource.transaction(async (manager) => {
            // Сначала понижаем прежнего лида: уникальный индекс не допускает двух лидов даже внутри транзакции
            if (current) {
                await manager.update(ProjectMemberEntity, {projectId: project.id, userId: current.userId}, {role: dto.previousLeadRole});
            }
            await manager.update(ProjectMemberEntity, {projectId: project.id, userId: target.userId}, {role: ProjectRole.Lead});
        });

        if (current) current.role = dto.previousLeadRole;
        target.role = ProjectRole.Lead;
        if (current) await this.events.memberRole(project, current.userId, current.role, false, user.id);
        await this.events.memberRole(project, target.userId, target.role, false, user.id);
        return sortMembers(project.members);
    }
}

function getMember(project: ProjectEntity, userId: number): ProjectMemberEntity {
    const member = project.members.find((candidate) => candidate.userId === userId);
    if (!member) throw new NotFoundException('Участник не найден');
    return member;
}

function sortMembers(members: ProjectMemberEntity[]): ProjectMemberEntity[] {
    const name = (member: ProjectMemberEntity) =>
        [member.user.surname, member.user.name, member.user.email].filter(Boolean).join(' ');
    return [...members].sort((a, b) =>
        Number(b.role === ProjectRole.Lead) - Number(a.role === ProjectRole.Lead) || name(a).localeCompare(name(b), 'ru'));
}

