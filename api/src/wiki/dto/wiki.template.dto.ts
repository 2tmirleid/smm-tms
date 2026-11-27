import {withoutRemovedEmbeds} from "../wiki.content.js";
import {ApiProperty, ApiPropertyOptional, PartialType} from "@nestjs/swagger";
import {IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength} from "class-validator";
import {AttachmentDto} from "../../attachments/attachment.dto.js";
import type {WikiDoc} from "../../entities/wiki.page.entity.js";
import {WikiTemplateEntity, WikiTemplateIcon} from "../../entities/wiki.template.entity.js";
import {summaryOf, UserSummaryDto} from "../../users/dto/user.summary.dto.js";
import {Trim} from "../../utils/validation.js";
import type {WikiTemplateDetails} from "../wiki.template.service.js";

const NAME_MAX = 255;
const DESCRIPTION_MAX = 300;

/** Шаблон в галерее «Новая страница»: без текста */
export class WikiTemplateDto {
    @ApiProperty()
    id: number;

    @ApiProperty({example: 'Инструкция к стенду'})
    name: string;

    @ApiProperty({type: String, nullable: true, example: 'Адреса, учётки, тестовые данные, кто отвечает, когда перезаливают'})
    description: string | null;

    @ApiProperty({enum: WikiTemplateIcon})
    icon: WikiTemplateIcon;

    @ApiProperty({example: '[Название стенда]: инструкция', description: 'Название новой страницы по умолчанию'})
    pageTitle: string;

    @ApiProperty({type: Number, nullable: true, description: 'Как часто перепроверять страницы по шаблону'})
    reviewIntervalMonths: number | null;

    @ApiProperty({description: 'Сколько страниц создали по шаблону'})
    usageCount: number;

    @ApiProperty({type: UserSummaryDto, nullable: true})
    createdBy: UserSummaryDto | null;

    @ApiProperty()
    createdAt: Date;

    /** template — с createdBy */
    static from(template: WikiTemplateEntity): WikiTemplateDto {
        return {
            id: template.id,
            name: template.name,
            description: template.description,
            icon: template.icon,
            pageTitle: template.pageTitle,
            reviewIntervalMonths: template.reviewIntervalMonths,
            usageCount: template.usageCount,
            createdBy: summaryOf(template.createdBy),
            createdAt: template.createdAt,
        };
    }
}

export class WikiTemplateDetailsDto extends WikiTemplateDto {
    @ApiProperty({type: Object, description: 'Документ редактора (TipTap JSON) — для предпросмотра'})
    content: WikiDoc;

    @ApiProperty({type: AttachmentDto, isArray: true, description: 'Картинки из текста'})
    attachments: AttachmentDto[];

    static fromDetails({template, attachments}: WikiTemplateDetails): WikiTemplateDetailsDto {
        return Object.assign(WikiTemplateDto.from(template), {
            content: withoutRemovedEmbeds(template.content),
            attachments: attachments.map((attachment) => AttachmentDto.from(attachment)),
        });
    }
}

export class CreateWikiTemplateDto {
    @ApiProperty({example: 'Инструкция к стенду'})
    @Trim()
    @IsString()
    @IsNotEmpty({message: 'Укажите название шаблона'})
    @MaxLength(NAME_MAX, {message: `Название шаблона: не длиннее ${NAME_MAX} символов`})
    name: string;

    @ApiPropertyOptional({type: String, nullable: true, example: 'Адреса, учётки, тестовые данные'})
    @IsOptional()
    @Trim()
    @IsString()
    @MaxLength(DESCRIPTION_MAX, {message: `Описание: не длиннее ${DESCRIPTION_MAX} символов`})
    description?: string | null;

    @ApiProperty({enum: WikiTemplateIcon})
    @IsEnum(WikiTemplateIcon, {message: 'Неизвестный значок шаблона'})
    icon: WikiTemplateIcon;
}

export class UpdateWikiTemplateDto extends PartialType(CreateWikiTemplateDto) {}
