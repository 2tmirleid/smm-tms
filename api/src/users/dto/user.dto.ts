import {ApiProperty} from "@nestjs/swagger";
import {UserEntity, UserRole} from "../../entities/user.entity.js";
import {avatarUrlOf} from "../avatar.storage.js";

export class UserDto {
    @ApiProperty()
    id: number;

    @ApiProperty()
    email: string;

    @ApiProperty({type: String, nullable: true, description: 'Ник без @'})
    username: string | null;

    @ApiProperty({type: String, nullable: true})
    name: string | null;

    @ApiProperty({type: String, nullable: true})
    surname: string | null;

    @ApiProperty({type: String, nullable: true})
    position: string | null;

    @ApiProperty({type: String, nullable: true})
    department: string | null;

    @ApiProperty({type: String, nullable: true})
    team: string | null;

    @ApiProperty({type: String, nullable: true, description: 'Путь от корня сервера API, например /upload/avatars/<uuid>.png'})
    avatarUrl: string | null;

    @ApiProperty({enum: UserRole})
    role: UserRole;

    @ApiProperty()
    active: boolean;

    @ApiProperty()
    createdAt: Date;

    @ApiProperty()
    updatedAt: Date;

    static from(user: UserEntity): UserDto {
        return {
            id: user.id,
            email: user.email,
            username: user.username ?? null,
            name: user.name ?? null,
            surname: user.surname ?? null,
            position: user.position ?? null,
            department: user.department ?? null,
            team: user.team ?? null,
            avatarUrl: avatarUrlOf(user.avatar),
            role: user.role,
            active: user.active,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        };
    }
}
