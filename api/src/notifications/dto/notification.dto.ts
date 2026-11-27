import {ApiProperty} from "@nestjs/swagger";
import {IsBoolean} from "class-validator";
import {NotificationEntity, NotificationType, SubjectKind} from "../../entities/notification.entity.js";
import {UserSummaryDto} from "../../users/dto/user.summary.dto.js";
import type {NotificationPage, NotificationSummary} from "../notification.service.js";
import {WATCHABLE} from "../watch.service.js";

export class NotificationProjectDto {
    @ApiProperty({example: 'BILL'})
    key: string;

    @ApiProperty({example: 'Биллинг'})
    name: string;
}

export class NotificationDto {
    @ApiProperty()
    id: number;

    @ApiProperty({enum: NotificationType})
    type: NotificationType;

    @ApiProperty({type: NotificationProjectDto})
    project: NotificationProjectDto;

    @ApiProperty({type: UserSummaryDto, nullable: true, description: 'Кто сделал; null — система'})
    actor: UserSummaryDto | null;

    @ApiProperty({enum: SubjectKind})
    subjectKind: SubjectKind;

    @ApiProperty({description: 'Можно отписаться от объекта (сценарий, дефект, страница вики)'})
    watchable: boolean;

    @ApiProperty({type: Object, description: 'Номера, названия, счётчики, отрывок — для текста и ссылки', example: {number: 3318, title: 'Пеня не пересчитывается'}})
    data: Record<string, unknown>;

    @ApiProperty({description: '«Мне»: требует получателя'})
    direct: boolean;

    @ApiProperty()
    read: boolean;

    @ApiProperty()
    createdAt: Date;

    /** notification загружен с project и actor */
    static from(notification: NotificationEntity): NotificationDto {
        return {
            id: notification.id,
            type: notification.type,
            project: {key: notification.project.key, name: notification.project.name},
            actor: notification.actor ? UserSummaryDto.from(notification.actor) : null,
            subjectKind: notification.subjectKind,
            watchable: WATCHABLE.includes(notification.subjectKind),
            data: notification.data,
            direct: notification.direct,
            read: notification.readAt !== null,
            createdAt: notification.createdAt,
        };
    }
}

export class NotificationPageDto {
    @ApiProperty({type: [NotificationDto]})
    items: NotificationDto[];

    @ApiProperty({description: 'Есть ещё старше — следующая страница с before = id последнего'})
    hasMore: boolean;

    static from(page: NotificationPage): NotificationPageDto {
        return {items: page.items.map((item) => NotificationDto.from(item)), hasMore: page.hasMore};
    }
}

export class NotificationSummaryDto implements NotificationSummary {
    @ApiProperty({description: 'Непрочитанных всего'})
    unread: number;

    @ApiProperty({description: 'Непрочитанных упоминаний'})
    mentions: number;

    @ApiProperty({description: 'Непрочитанных «Мне»'})
    direct: number;

    @ApiProperty({description: 'Есть новые с прошлого открытия списка — красная точка'})
    hasNew: boolean;
}

export class WatchStateDto {
    @ApiProperty()
    watching: boolean;

    @ApiProperty({description: 'Сколько человек отслеживает'})
    watchers: number;
}

export class SetWatchingDto {
    @ApiProperty()
    @IsBoolean()
    watching: boolean;
}
