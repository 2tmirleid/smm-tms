import {ApiProperty} from "@nestjs/swagger";
import {IsIn, IsInt} from "class-validator";
import {MEMBER_ROLES, ProjectRole} from "../../entities/project.member.entity.js";

const ROLE_MESSAGE = 'Роль: QA, AQA или Аналитик (лид назначается передачей лидерства)';

export class AddMemberDto {
    @ApiProperty()
    @IsInt({message: 'Укажите пользователя'})
    userId: number;

    @ApiProperty({enum: MEMBER_ROLES})
    @IsIn(MEMBER_ROLES, {message: ROLE_MESSAGE})
    role: ProjectRole;
}

export class UpdateMemberDto {
    @ApiProperty({enum: MEMBER_ROLES})
    @IsIn(MEMBER_ROLES, {message: ROLE_MESSAGE})
    role: ProjectRole;
}

export class TransferLeadDto {
    @ApiProperty({description: 'Участник проекта, который станет лидом'})
    @IsInt({message: 'Укажите нового лида'})
    userId: number;

    @ApiProperty({enum: MEMBER_ROLES, description: 'Какая роль останется у прежнего лида'})
    @IsIn(MEMBER_ROLES, {message: ROLE_MESSAGE})
    previousLeadRole: ProjectRole;
}
