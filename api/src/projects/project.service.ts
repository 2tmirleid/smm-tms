import {BadRequestException, ConflictException, Injectable} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {DataSource, Repository} from "typeorm";
import type {AuthUser} from "../auth/auth.types.js";
import {ProjectEntity} from "../entities/project.entity.js";
import {ProjectMemberEntity, ProjectRole} from "../entities/project.member.entity.js";
import {UserEntity} from "../entities/user.entity.js";
import {AvatarStorage} from "../users/avatar.storage.js";
import type {ImageFile} from "../users/avatar.storage.js";
import {CreateProjectDto} from "./dto/create.project.dto.js";
import {UpdateProjectDto} from "./dto/update.project.dto.js";
import {isAdmin, ProjectAccess} from "./project.access.js";

@Injectable()
export class ProjectService {
    constructor(
        @InjectRepository(ProjectEntity) private readonly projects: Repository<ProjectEntity>,
        @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
        private readonly dataSource: DataSource,
        private readonly access: ProjectAccess,
        private readonly avatarStorage: AvatarStorage,
    ) {}

    list(user: AuthUser, includeArchived: boolean): Promise<ProjectEntity[]> {
        return this.visible(user, includeArchived);
    }

    findOne(key: string, user: AuthUser): Promise<ProjectEntity> {
        return this.access.getVisible(key, user);
    }

    async create(dto: CreateProjectDto): Promise<ProjectEntity> {
        const key = dto.key.toUpperCase();
        if (await this.projects.existsBy({key})) {
            throw new ConflictException('Проект с таким ключом уже есть');
        }

        const lead = await this.users.findOneBy({id: dto.leadId});
        if (!lead) throw new BadRequestException('Пользователь для роли лида не найден');
        if (!lead.active) throw new BadRequestException('Нельзя назначить лидом заблокированного пользователя');

        const projectId = await this.dataSource.transaction(async (manager) => {
            const project = await manager.save(manager.create(ProjectEntity, {
                key,
                name: dto.name,
                description: dto.description ?? null,
                color: dto.color,
            }));
            await manager.save(manager.create(ProjectMemberEntity, {
                projectId: project.id,
                userId: lead.id,
                role: ProjectRole.Lead,
            }));
            return project.id;
        });
        return this.reload(projectId);
    }

    async update(key: string, user: AuthUser, dto: UpdateProjectDto): Promise<ProjectEntity> {
        const project = await this.access.getManageable(key, user);
        await this.projects.save(this.projects.merge(project, dto));
        return this.reload(project.id);
    }

    /** Аватар меняют лид и админ — те же, кто правит проект */
    async setAvatar(key: string, user: AuthUser, file: ImageFile): Promise<ProjectEntity> {
        const project = await this.access.getManageable(key, user);
        const previous = project.avatar;

        const avatar = await this.avatarStorage.save(file);
        try {
            await this.projects.update(project.id, {avatar});
        } catch (error) {
            await this.avatarStorage.remove(avatar);
            throw error;
        }

        if (previous) await this.avatarStorage.remove(previous);
        return this.reload(project.id);
    }

    async setArchived(key: string, user: AuthUser, archived: boolean): Promise<ProjectEntity> {
        const project = await this.access.getViewable(key, user);
        await this.projects.update(project.id, {archivedAt: archived ? new Date() : null});
        return this.reload(project.id);
    }

    /** Админу — все проекты (архивные — по запросу), остальным — неархивные, где они участники */
    private visible(user: AuthUser, includeArchived: boolean): Promise<ProjectEntity[]> {
        const query = this.projects.createQueryBuilder('project')
            .leftJoinAndSelect('project.members', 'member')
            .leftJoinAndSelect('member.user', 'memberUser')
            .orderBy('project.name', 'ASC');

        if (!(isAdmin(user) && includeArchived)) {
            query.andWhere('project.archivedAt IS NULL');
        }
        if (!isAdmin(user)) {
            query.andWhere(
                'EXISTS (SELECT 1 FROM project_members mine WHERE mine.project_id = project.id AND mine.user_id = :userId)',
                {userId: user.id},
            );
        }
        return query.getMany();
    }

    private reload(id: number): Promise<ProjectEntity> {
        return this.projects.findOneOrFail({where: {id}, relations: {members: {user: true}}});
    }


}
