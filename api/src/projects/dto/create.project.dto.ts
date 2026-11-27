import {ApiProperty, ApiPropertyOptional} from "@nestjs/swagger";
import {IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength} from "class-validator";
import {PROJECT_COLORS} from "../../entities/project.entity.js";
import type {ProjectColor} from "../../entities/project.entity.js";

export class CreateProjectDto {
    @ApiProperty({example: 'BILL', description: 'От 2 до 10 латинских букв и цифр, с буквы; хранится заглавными, не меняется'})
    @Matches(/^[A-Za-z][A-Za-z0-9]{1,9}$/, {message: 'Ключ: от 2 до 10 латинских букв и цифр, начинается с буквы'})
    key: string;

    @ApiProperty({example: 'Биллинг'})
    @IsString()
    @IsNotEmpty({message: 'Укажите название проекта'})
    @MaxLength(255, {message: 'Название: не длиннее 255 символов'})
    name: string;

    @ApiPropertyOptional({type: String, nullable: true})
    @IsOptional()
    @IsString()
    @MaxLength(2000, {message: 'Описание: не длиннее 2000 символов'})
    description?: string | null;

    @ApiProperty({enum: PROJECT_COLORS})
    @IsIn(PROJECT_COLORS, {message: 'Неизвестный цвет плашки'})
    color: ProjectColor;

    @ApiProperty({description: 'Пользователь, который станет лидом проекта'})
    @IsInt({message: 'Укажите лида проекта'})
    leadId: number;
}
