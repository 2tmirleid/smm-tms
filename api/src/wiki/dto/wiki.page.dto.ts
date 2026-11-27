import {withoutRemovedEmbeds} from "../wiki.content.js";
import {ApiProperty, ApiPropertyOptional} from "@nestjs/swagger";
import {IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength} from "class-validator";
import {AttachmentDto} from "../../attachments/attachment.dto.js";
import {WIKI_TITLE_MAX, WikiPageEntity} from "../../entities/wiki.page.entity.js";
import type {WikiDoc, WikiDraft} from "../../entities/wiki.page.entity.js";
import {summaryOf, UserSummaryDto} from "../../users/dto/user.summary.dto.js";
import {IsOmittable, Trim} from "../../utils/validation.js";
import {excerptOf, REVIEW_INTERVALS, reviewDueAt, statusOf, WikiPageStatus} from "../wiki.content.js";
import type {WikiPageDetails} from "../wiki.page.service.js";
import {WikiBacklinkDto} from "./wiki.editor.dto.js";

const REASON_MAX = 500;
const INTERVAL_MESSAGE = `Перепроверять можно раз в ${REVIEW_INTERVALS.join(', ')} месяцев или не перепроверять`;

/** Страница в дереве и на главной вики: без текста, только превью */
export class WikiPageSummaryDto {
    @ApiProperty()
    id: number;

    @ApiProperty({type: Number, nullable: true, description: 'null — страница в корне'})
    sectionId: number | null;

    @ApiProperty({example: 'Импорт реестров: как тестировать'})
    title: string;

    @ApiProperty({description: 'Порядок среди страниц раздела'})
    position: number;

    @ApiProperty({enum: WikiPageStatus, description: 'draft — черновик, review — пора проверить, outdated — устарело'})
    status: WikiPageStatus;

    @ApiProperty({description: 'Начало текста — для карточек'})
    excerpt: string;

    @ApiProperty({type: UserSummaryDto, nullable: true})
    owner: UserSummaryDto | null;

    @ApiProperty({type: UserSummaryDto, nullable: true, description: 'Кто последним менял название или текст'})
    editedBy: UserSummaryDto | null;

    @ApiProperty()
    editedAt: Date;

    @ApiProperty({description: 'Опубликованная версия; 0 — черновик'})
    version: number;

    @ApiProperty({type: Date, nullable: true, description: 'Закреплена на главной вики'})
    pinnedAt: Date | null;

    @ApiProperty({type: Date, nullable: true, description: 'До какого дня страница считается проверенной'})
    reviewDueAt: Date | null;

    @ApiProperty({type: String, nullable: true, description: 'Почему отметили устаревшей'})
    outdatedReason: string | null;

    @ApiProperty({type: String, isArray: true})
    tags: string[];

    @ApiProperty({type: String, nullable: true, description: 'Что изменилось в последней публикации'})
    changeNote: string | null;

    /** page — с owner и editedBy */
    static from(page: WikiPageEntity): WikiPageSummaryDto {
        return {
            id: page.id,
            sectionId: page.sectionId,
            title: page.title,
            position: page.position,
            status: statusOf(page),
            excerpt: excerptOf(page.contentText),
            owner: summaryOf(page.owner),
            editedBy: summaryOf(page.editedBy),
            editedAt: page.editedAt,
            version: page.version,
            pinnedAt: page.pinnedAt,
            reviewDueAt: reviewDueAt(page),
            outdatedReason: page.outdatedAt ? page.outdatedReason : null,
            tags: page.tags,
            changeNote: page.changeNote,
        };
    }
}

/** Неопубликованная правка из редактора — её видят только те, кто может править страницу */
export class WikiDraftDto implements WikiDraft {
    @ApiProperty()
    title: string;

    @ApiProperty({type: Object, description: 'Документ редактора (TipTap JSON)'})
    content: WikiDoc;

    @ApiProperty({type: Number, nullable: true})
    sectionId: number | null;

    @ApiProperty({type: Number, nullable: true})
    ownerId: number | null;

    @ApiProperty({type: Number, nullable: true, enum: REVIEW_INTERVALS})
    reviewIntervalMonths: number | null;

    @ApiProperty({type: String, isArray: true})
    tags: string[];

    @ApiProperty()
    savedAt: Date;

    @ApiProperty({type: UserSummaryDto, nullable: true})
    savedBy: UserSummaryDto | null;
}

export class WikiPageDto extends WikiPageSummaryDto {
    @ApiProperty({type: Object, description: 'Документ редактора (TipTap JSON)'})
    content: WikiDoc;

    @ApiProperty({type: UserSummaryDto, nullable: true})
    createdBy: UserSummaryDto | null;

    @ApiProperty()
    createdAt: Date;

    @ApiProperty({type: Date, nullable: true})
    publishedAt: Date | null;

    @ApiProperty({type: Number, nullable: true, enum: REVIEW_INTERVALS, description: 'Перепроверять раз в столько месяцев'})
    reviewIntervalMonths: number | null;

    @ApiProperty({type: Date, nullable: true, description: 'Когда последний раз подтвердили актуальность'})
    reviewedAt: Date | null;

    @ApiProperty({type: Date, nullable: true})
    outdatedAt: Date | null;

    @ApiProperty({type: UserSummaryDto, nullable: true})
    outdatedBy: UserSummaryDto | null;

    @ApiProperty()
    commentsCount: number;

    @ApiProperty({description: 'Текущий пользователь может править страницу'})
    canEdit: boolean;

    @ApiProperty({type: WikiDraftDto, nullable: true, description: 'Есть только у тех, кто может править'})
    draft: WikiDraftDto | null;

    @ApiProperty({type: AttachmentDto, isArray: true, description: 'Вложения и картинки из текста'})
    attachments: AttachmentDto[];

    @ApiProperty({type: WikiBacklinkDto, isArray: true, description: 'Страницы, которые ссылаются на эту'})
    backlinks: WikiBacklinkDto[];

    /** page — с owner, editedBy, createdBy, outdatedBy, draftBy */
    static fromDetails({page, commentsCount, canEdit, attachments, backlinks}: WikiPageDetails): WikiPageDto {
        const draft = canEdit && page.draft && page.draftSavedAt ? {...page.draft, content: withoutRemovedEmbeds(page.draft.content), savedAt: page.draftSavedAt, savedBy: summaryOf(page.draftBy)} : null;
        return Object.assign(WikiPageSummaryDto.from(page), {
            content: withoutRemovedEmbeds(page.content),
            createdBy: summaryOf(page.createdBy),
            createdAt: page.createdAt,
            publishedAt: page.publishedAt,
            reviewIntervalMonths: page.reviewIntervalMonths,
            reviewedAt: page.reviewedAt,
            outdatedAt: page.outdatedAt,
            outdatedBy: summaryOf(page.outdatedBy),
            commentsCount,
            canEdit,
            draft,
            attachments: attachments.map((attachment) => AttachmentDto.from(attachment)),
            backlinks: backlinks.map(({id, title}) => ({id, title})),
        });
    }
}

export class CreateWikiPageDto {
    @ApiProperty({example: 'ci-stand: инструкция'})
    @Trim()
    @IsString()
    @IsNotEmpty({message: 'Укажите название страницы'})
    @MaxLength(WIKI_TITLE_MAX, {message: `Название страницы: не длиннее ${WIKI_TITLE_MAX} символов`})
    title: string;

    @ApiPropertyOptional({type: Number, nullable: true, description: 'Раздел; не указан — в корне'})
    @IsOptional()
    @IsInt()
    sectionId?: number | null;

    @ApiPropertyOptional({type: Number, nullable: true, enum: REVIEW_INTERVALS})
    @IsOptional()
    @IsIn(REVIEW_INTERVALS, {message: INTERVAL_MESSAGE})
    reviewIntervalMonths?: number | null;

    @ApiPropertyOptional({type: Number, nullable: true, description: 'Шаблон: его текст станет текстом черновика'})
    @IsOptional()
    @IsInt()
    templateId?: number | null;
}

/** Параметры страницы; текст меняется вместе с публикацией */
export class UpdateWikiPageDto {
    @ApiPropertyOptional({example: 'ci-stand: инструкция'})
    @IsOmittable()
    @Trim()
    @IsString()
    @IsNotEmpty({message: 'Укажите название страницы'})
    @MaxLength(WIKI_TITLE_MAX, {message: `Название страницы: не длиннее ${WIKI_TITLE_MAX} символов`})
    title?: string;

    @ApiPropertyOptional({type: Number, nullable: true, enum: REVIEW_INTERVALS})
    @IsOptional()
    @IsIn(REVIEW_INTERVALS, {message: INTERVAL_MESSAGE})
    reviewIntervalMonths?: number | null;

    @ApiPropertyOptional({description: 'Новый владелец — участник проекта'})
    @IsOmittable()
    @IsInt()
    ownerId?: number;
}

export class OutdatedDto {
    @ApiProperty({example: 'после релиза 4.8 набор пересобрали'})
    @Trim()
    @IsString()
    @IsNotEmpty({message: 'Напишите, что устарело'})
    @MaxLength(REASON_MAX, {message: `Причина: не длиннее ${REASON_MAX} символов`})
    reason: string;
}
