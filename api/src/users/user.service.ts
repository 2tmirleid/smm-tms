import {BadRequestException, ConflictException, Injectable, NotFoundException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {Repository} from "typeorm";
import {RefreshSessionEntity} from "../entities/refresh.session.entity.js";
import {UserEntity, UserRole} from "../entities/user.entity.js";
import {CreateUserDto} from "./dto/create.user.dto.js";
import {UpdateUserDto} from "./dto/update.user.dto.js";
import {AvatarStorage, ImageFile} from "./avatar.storage.js";
import {PasswordHasher} from "./password.hasher.js";

// Через API имя и фамилия обязательны (CreateUserDto), но первого админа сидер создаёт без них
export type NewUser = Omit<CreateUserDto, 'name' | 'surname'> & Partial<Pick<CreateUserDto, 'name' | 'surname'>>;

@Injectable()
export class UserService {
    constructor(
        @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
        private readonly passwordHasher: PasswordHasher,
        private readonly avatarStorage: AvatarStorage,
    ) {}

    findById(id: number): Promise<UserEntity | null> {
        return this.users.findOneBy({id});
    }

    findAll(): Promise<UserEntity[]> {
        return this.users.find({order: {surname: 'ASC', name: 'ASC', email: 'ASC'}});
    }

    async findByCredentials(email: string, password: string): Promise<UserEntity | null> {
        const user = await this.users.findOneBy({email: normalizeEmail(email)});
        const passwordMatches = await this.passwordHasher.verify(password, user?.password);
        return passwordMatches ? user : null;
    }

    hasAdmin(): Promise<boolean> {
        return this.users.existsBy({role: UserRole.Admin});
    }

    async create(data: NewUser): Promise<UserEntity> {
        const email = normalizeEmail(data.email);
        await this.assertEmailFree(email);
        if (data.username) await this.assertUsernameFree(data.username);

        return this.users.save(this.users.create({
            ...data,
            email,
            password: await this.passwordHasher.hash(data.password),
        }));
    }

    /** actorId — кто меняет: администратор не может снять роль администратора сам с себя */
    async update(id: number, dto: UpdateUserDto, actorId: number): Promise<UserEntity> {
        const user = await this.getById(id);
        if (id === actorId && dto.role !== undefined && dto.role !== UserRole.Admin) {
            throw new BadRequestException('Нельзя снять роль администратора с самого себя');
        }

        const {email, password, ...profile} = dto;
        if (email !== undefined) {
            const normalized = normalizeEmail(email);
            if (normalized !== user.email) await this.assertEmailFree(normalized);
            user.email = normalized;
        }
        if (profile.username && profile.username !== user.username) await this.assertUsernameFree(profile.username);
        if (password !== undefined) user.password = await this.passwordHasher.hash(password);

        return this.users.save(this.users.merge(user, profile));
    }

    /** Блокировка вместо удаления: история и участие в проектах сохраняются, войти нельзя */
    async block(id: number, actorId: number): Promise<UserEntity> {
        if (id === actorId) throw new BadRequestException('Нельзя заблокировать самого себя');
        const user = await this.getById(id);

        await this.users.manager.transaction(async (manager) => {
            await manager.update(UserEntity, id, {active: false});
            // Завершаем все сессии сразу: иначе после разблокировки снова заработали бы старые refresh-токены
            await manager.delete(RefreshSessionEntity, {user: {id}});
        });
        user.active = false;
        return user;
    }

    async unblock(id: number): Promise<UserEntity> {
        const user = await this.getById(id);
        user.active = true;
        return this.users.save(user);
    }

    async setAvatar(id: number, file: ImageFile): Promise<UserEntity> {
        const user = await this.getById(id);
        const previous = user.avatar;

        user.avatar = await this.avatarStorage.save(file);
        try {
            await this.users.save(user);
        } catch (error) {
            await this.avatarStorage.remove(user.avatar);
            throw error;
        }

        if (previous) await this.avatarStorage.remove(previous);
        return user;
    }

    private async getById(id: number): Promise<UserEntity> {
        const user = await this.findById(id);
        if (!user) throw new NotFoundException('Пользователь не найден');
        return user;
    }

    private async assertEmailFree(email: string): Promise<void> {
        if (await this.users.existsBy({email})) {
            throw new ConflictException('Пользователь с такой почтой уже существует');
        }
    }

    private async assertUsernameFree(username: string): Promise<void> {
        if (await this.users.existsBy({username})) {
            throw new ConflictException('Этот ник уже занят');
        }
    }
}

function normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
}
