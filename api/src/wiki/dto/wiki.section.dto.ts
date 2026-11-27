import {ApiProperty, ApiPropertyOptional} from "@nestjs/swagger";
import {IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min} from "class-validator";
import {WIKI_SECTION_NAME_MAX, WikiSectionEntity} from "../../entities/wiki.section.entity.js";
import {Trim} from "../../utils/validation.js";

export class WikiSectionDto {
    @ApiProperty()
    id: number;

    @ApiProperty({type: Number, nullable: true, description: 'null — раздел в корне'})
    parentId: number | null;

    @ApiProperty({example: 'Стенды и окружения'})
    name: string;

    @ApiProperty({description: 'Порядок среди соседних разделов'})
    position: number;

    static from(section: WikiSectionEntity): WikiSectionDto {
        return {id: section.id, parentId: section.parentId, name: section.name, position: section.position};
    }
}

export class WikiSectionNameDto {
    @ApiProperty({example: 'Стенды и окружения'})
    @Trim()
    @IsString()
    @IsNotEmpty({message: 'Укажите название раздела'})
    @MaxLength(WIKI_SECTION_NAME_MAX, {message: `Название раздела: не длиннее ${WIKI_SECTION_NAME_MAX} символов`})
    name: string;
}

export class CreateWikiSectionDto extends WikiSectionNameDto {
    @ApiPropertyOptional({type: Number, nullable: true, description: 'Родительский раздел; не указан — в корне'})
    @IsOptional()
    @IsInt()
    parentId?: number | null;
}

/** Перемещение раздела или страницы: в какой раздел и на какое место среди соседей того же вида */
export class WikiMoveDto {
    @ApiProperty({type: Number, nullable: true, description: 'Раздел назначения; null — корень'})
    @IsOptional()
    @IsInt()
    sectionId: number | null;

    @ApiProperty({description: 'Место среди соседей, с нуля; больше их числа — в конец'})
    @IsInt()
    @Min(0)
    position: number;
}
