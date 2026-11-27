import {ApiProperty} from "@nestjs/swagger";
import {PROJECT_COLORS, ProjectEntity} from "../../entities/project.entity.js";
import type {ProjectColor} from "../../entities/project.entity.js";
import {ProjectMemberEntity, ProjectRole} from "../../entities/project.member.entity.js";
import {avatarUrlOf} from "../../users/avatar.storage.js";
import {UserSummaryDto} from "../../users/dto/user.summary.dto.js";

export class ProjectDto {
    @ApiProperty()
    id: number;

    @ApiProperty({example: 'BILL'})
    key: string;

    @ApiProperty({example: 'Биллинг'})
    name: string;

    @ApiProperty({type: String, nullable: true})
    description: string | null;

    @ApiProperty({enum: PROJECT_COLORS})
    color: ProjectColor;

    @ApiProperty({type: String, nullable: true, description: 'Путь от корня сервера API, например /upload/avatars/<uuid>.png; null — плитка с буквой'})
    avatarUrl: string | null;

    @ApiProperty()
    archived: boolean;

    @ApiProperty({type: UserSummaryDto, nullable: true})
    lead: UserSummaryDto | null;

    @ApiProperty()
    membersCount: number;




    @ApiProperty({description: 'Открытые дефекты'})
    openDefectsCount: number;


    @ApiProperty({enum: ProjectRole, nullable: true, description: 'Роль текущего пользователя; null — не участник (админ)'})
    myRole: ProjectRole | null;

    @ApiProperty({type: Date, nullable: true, description: 'С какого момента текущий пользователь в проекте'})
    myJoinedAt: Date | null;

    @ApiProperty()
    createdAt: Date;

    /** project должен быть загружен вместе с members.user */
    static from(project: ProjectEntity, viewerId: number): ProjectDto {
        const lead = project.members.find((member) => member.role === ProjectRole.Lead);
        const mine = project.members.find((member) => member.userId === viewerId);
        // «Участнику» открыта только вики: счётчик дефектов ему не отдаём
        const wikiOnly = mine?.role === ProjectRole.Member;
        return {
            id: project.id,
            key: project.key,
            name: project.name,
            description: project.description,
            color: project.color,
            avatarUrl: avatarUrlOf(project.avatar),
            archived: project.archivedAt !== null,
            lead: lead ? UserSummaryDto.from(lead.user) : null,
            membersCount: project.members.length,
            openDefectsCount: wikiOnly ? 0 : project.openDefectsCount,
            myRole: mine?.role ?? null,
            myJoinedAt: mine?.joinedAt ?? null,
            createdAt: project.createdAt,
        };
    }
}

export class ProjectMemberDto {
    @ApiProperty({type: UserSummaryDto})
    user: UserSummaryDto;

    @ApiProperty({enum: ProjectRole})
    role: ProjectRole;

    @ApiProperty()
    joinedAt: Date;

    /** member должен быть загружен вместе с user */
    static from(member: ProjectMemberEntity): ProjectMemberDto {
        return {
            user: UserSummaryDto.from(member.user),
            role: member.role,
            joinedAt: member.joinedAt,
        };
    }
}
