import {Injectable} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {In, Repository} from "typeorm";
import {SubjectKind} from "../entities/notification.entity.js";
import type {UserEntity} from "../entities/user.entity.js";
import {WatchEntity} from "../entities/watch.entity.js";

/** Что отслеживают: сценарий, дефект или страница вики — по id в базе */
export interface Subject {
    kind: SubjectKind;
    id: number;
}

export const WATCHABLE: readonly SubjectKind[] = [SubjectKind.Task, SubjectKind.Defect, SubjectKind.WikiPage];

/**
 * Отслеживание. Автор, владелец, ревьюер и комментаторы подписываются сами (auto); кнопкой «Отслеживать»
 * подписываются и отписываются явно. Отписавшегося автоматическая подписка больше не возвращает
 */
@Injectable()
export class WatchService {
    constructor(@InjectRepository(WatchEntity) private readonly watches: Repository<WatchEntity>) {}

    async auto(subject: Subject, userIds: readonly (number | null | undefined)[]): Promise<void> {
        const ids = [...new Set(userIds.filter((id): id is number => typeof id === 'number'))];
        if (!ids.length) return;
        await this.watches.createQueryBuilder().insert()
            .values(ids.map((userId) => ({userId, subjectKind: subject.kind, subjectId: subject.id, watching: true})))
            .orIgnore()
            .execute();
    }

    async set(subject: Subject, userId: number, watching: boolean): Promise<void> {
        await this.watches.upsert({userId, subjectKind: subject.kind, subjectId: subject.id, watching}, ['userId', 'subjectKind', 'subjectId']);
    }

    async watcherIds(subject: Subject): Promise<number[]> {
        const rows = await this.watches.find({select: {userId: true}, where: {subjectKind: subject.kind, subjectId: subject.id, watching: true}});
        return rows.map((row) => row.userId);
    }

    /** Кто отслеживает — по фамилии и имени, для списка «Отслеживают» */
    async watchers(subject: Subject): Promise<UserEntity[]> {
        const rows = await this.watches.find({
            where: {subjectKind: subject.kind, subjectId: subject.id, watching: true},
            relations: {user: true},
        });
        const name = (user: UserEntity) => [user.surname, user.name, user.email].filter(Boolean).join(' ');
        return rows.map((row) => row.user).sort((a, b) => name(a).localeCompare(name(b), 'ru'));
    }

    /** Отслеживает ли пользователь объект и сколько всего отслеживающих — для кнопки «Отслеживать» */
    async state(subject: Subject, userId: number): Promise<{watching: boolean; watchers: number}> {
        const ids = await this.watcherIds(subject);
        return {watching: ids.includes(userId), watchers: ids.length};
    }

    /** Объект удалили — его подписки больше не нужны */
    async forget(kind: SubjectKind, ids: readonly number[]): Promise<void> {
        if (ids.length) await this.watches.delete({subjectKind: kind, subjectId: In([...ids])});
    }
}
