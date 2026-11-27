import {withoutRemovedEmbeds} from "../wiki.content.js";
import {ApiProperty, ApiPropertyOptional} from "@nestjs/swagger";
import {ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateBy} from "class-validator";
import {WIKI_TITLE_MAX} from "../../entities/wiki.page.entity.js";
import type {WikiDoc, WikiDraft} from "../../entities/wiki.page.entity.js";
import {WikiPageVersionEntity} from "../../entities/wiki.page.version.entity.js";
import {summaryOf, UserSummaryDto} from "../../users/dto/user.summary.dto.js";
import {Trim, TrimEach} from "../../utils/validation.js";
import {REVIEW_INTERVALS} from "../wiki.content.js";

/** JSON документа целиком; столько хватит на длинную страницу с таблицами */
const DOC_MAX_LENGTH = 1_000_000;
const NOTE_MAX = 500;
const TAGS_MAX = 20;
const TAG_MAX = 50;

function isWikiDoc(value: unknown): value is WikiDoc {
    if (typeof value !== 'object' || value === null) return false;
    const {type, content} = value as {type?: unknown; content?: unknown};
    return type === 'doc' && (content === undefined || Array.isArray(content));
}

/** Документ редактора: {type: 'doc', content: [...]} не больше DOC_MAX_LENGTH символов в JSON */
const IsWikiDoc = () => ValidateBy({
    name: 'isWikiDoc',
    validator: {
        validate: (value: unknown) => isWikiDoc(value) && JSON.stringify(value).length <= DOC_MAX_LENGTH,
        defaultMessage: () => 'Текст страницы не распознан или слишком большой',
    },
});

/** Что лежит в редакторе: текст и параметры страницы. Черновик сохраняется как есть, даже без названия */
export class SaveWikiDraftDto implements WikiDraft {
    @ApiProperty({example: 'Импорт реестров: как тестировать'})
    @Trim()
    @IsString()
    @MaxLength(WIKI_TITLE_MAX, {message: `Название страницы: не длиннее ${WIKI_TITLE_MAX} символов`})
    title: string;

    @ApiProperty({type: Object, description: 'Документ редактора (TipTap JSON)'})
    @IsWikiDoc()
    content: WikiDoc;

    @ApiProperty({type: Number, nullable: true, description: 'Раздел; null — корень'})
    @IsOptional()
    @IsInt()
    sectionId: number | null;

    @ApiProperty({type: Number, nullable: true, description: 'Владелец — участник проекта'})
    @IsOptional()
    @IsInt()
    ownerId: number | null;

    @ApiProperty({type: Number, nullable: true, enum: REVIEW_INTERVALS})
    @IsOptional()
    @IsIn(REVIEW_INTERVALS, {message: `Перепроверять можно раз в ${REVIEW_INTERVALS.join(', ')} месяцев или не перепроверять`})
    reviewIntervalMonths: number | null;

    @ApiProperty({type: String, isArray: true, example: ['импорт', 'реестры', 'релиз 4.9']})
    @TrimEach()
    @IsArray()
    @ArrayMaxSize(TAGS_MAX, {message: `Не больше ${TAGS_MAX} меток`})
    @IsString({each: true})
    @MaxLength(TAG_MAX, {each: true, message: `Метка: не длиннее ${TAG_MAX} символов`})
    tags: string[];
}

export class PublishWikiPageDto extends SaveWikiDraftDto {
    @ApiProperty({example: 'Импорт реестров: как тестировать'})
    @IsNotEmpty({message: 'Укажите название страницы'})
    declare title: string;

    @ApiPropertyOptional({type: String, nullable: true, example: 'Добавил раздел про отрицательные суммы'})
    @IsOptional()
    @Trim()
    @IsString()
    @MaxLength(NOTE_MAX, {message: `Что изменилось: не длиннее ${NOTE_MAX} символов`})
    changeNote?: string | null;

    @ApiPropertyOptional({default: true, description: '«Уведомить отслеживающих» о новой версии'})
    @IsOptional()
    @IsBoolean()
    notifyWatchers?: boolean;
}

export class WikiDraftSavedDto {
    @ApiProperty()
    draftSavedAt: Date;
}

export class WikiVersionSummaryDto {
    @ApiProperty({example: 7})
    version: number;

    @ApiProperty()
    title: string;

    @ApiProperty({type: String, nullable: true})
    changeNote: string | null;

    @ApiProperty({type: UserSummaryDto, nullable: true})
    author: UserSummaryDto | null;

    @ApiProperty()
    createdAt: Date;

    /** version — с author */
    static from(version: WikiPageVersionEntity): WikiVersionSummaryDto {
        return {
            version: version.version,
            title: version.title,
            changeNote: version.changeNote,
            author: summaryOf(version.author),
            createdAt: version.createdAt,
        };
    }
}

export class WikiVersionDto extends WikiVersionSummaryDto {
    @ApiProperty({type: Object, description: 'Документ редактора (TipTap JSON)'})
    content: WikiDoc;

    static fromVersion(version: WikiPageVersionEntity): WikiVersionDto {
        return Object.assign(WikiVersionSummaryDto.from(version), {content: withoutRemovedEmbeds(version.content)});
    }
}

/** Страница вики, которая ссылается на эту */
export class WikiBacklinkDto {
    @ApiProperty()
    id: number;

    @ApiProperty()
    title: string;
}
