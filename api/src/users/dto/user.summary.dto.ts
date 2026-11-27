import {ApiProperty} from "@nestjs/swagger";
import {UserEntity} from "../../entities/user.entity.js";
import {avatarUrlOf} from "../avatar.storage.js";

/** Краткая карточка пользователя: для списков участников и выбора людей */
export class UserSummaryDto {
    @ApiProperty()
    id: number;

    @ApiProperty()
    email: string;

    @ApiProperty({type: String, nullable: true})
    name: string | null;

    @ApiProperty({type: String, nullable: true})
    surname: string | null;

    @ApiProperty({type: String, nullable: true})
    username: string | null;

    @ApiProperty({type: String, nullable: true})
    position: string | null;

    @ApiProperty({type: String, nullable: true})
    avatarUrl: string | null;

    @ApiProperty({description: 'false — пользователь заблокирован'})
    active: boolean;

    static from(user: UserEntity): UserSummaryDto {
        return {
            id: user.id,
            email: user.email,
            name: user.name ?? null,
            surname: user.surname ?? null,
            username: user.username ?? null,
            position: user.position ?? null,
            avatarUrl: avatarUrlOf(user.avatar),
            active: user.active,
        };
    }
}

/** Для необязательных связей: владелец, автор комментария и т. п. */
export const summaryOf = (user: UserEntity | null): UserSummaryDto | null => (user ? UserSummaryDto.from(user) : null);
