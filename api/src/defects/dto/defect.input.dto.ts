import {ApiProperty, ApiPropertyOptional, PartialType} from "@nestjs/swagger";
import {
    ArrayMaxSize,
    ArrayNotEmpty,
    IsArray,
    IsEnum,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
} from "class-validator";
import {DefectSeverity, DefectStatus} from "../../entities/defect.entity.js";
import {IsOmittable, Trim, TrimEach} from "../../utils/validation.js";

const TEXT_MAX = 20_000;

export class CreateDefectDto {
    @ApiProperty({example: 'Отклонённые строки не отображаются в отчёте о загрузке'})
    @Trim()
    @IsString()
    @IsNotEmpty({message: 'Укажите название'})
    @MaxLength(500, {message: 'Название: не длиннее 500 символов'})
    title: string;

    @ApiPropertyOptional({type: String, nullable: true, description: 'Markdown'})
    @IsOptional()
    @IsString()
    @MaxLength(TEXT_MAX, {message: `Предусловия: не длиннее ${TEXT_MAX} символов`})
    preconditions?: string | null;

    @ApiProperty({type: String, isArray: true, example: ['Открыть «Платежи → Импорт реестров»']})
    @TrimEach()
    @IsArray()
    @ArrayNotEmpty({message: 'Добавьте хотя бы один шаг воспроизведения'})
    @ArrayMaxSize(100, {message: 'Не больше 100 шагов'})
    @IsString({each: true})
    @IsNotEmpty({each: true, message: 'Опишите действие в каждом шаге'})
    @MaxLength(5_000, {each: true, message: 'Шаг: не длиннее 5000 символов'})
    steps: string[];

    @ApiProperty({description: 'Markdown'})
    @Trim()
    @IsString()
    @IsNotEmpty({message: 'Опишите фактический результат'})
    @MaxLength(TEXT_MAX)
    actualResult: string;

    @ApiProperty({description: 'Markdown'})
    @Trim()
    @IsString()
    @IsNotEmpty({message: 'Опишите ожидаемый результат'})
    @MaxLength(TEXT_MAX)
    expectedResult: string;

    @ApiProperty({enum: DefectSeverity})
    @IsEnum(DefectSeverity, {message: 'Выберите серьёзность'})
    severity: DefectSeverity;

    @ApiPropertyOptional({enum: DefectStatus, default: DefectStatus.New})
    @IsOmittable()
    @IsEnum(DefectStatus, {message: 'Неизвестный статус'})
    status?: DefectStatus;

    @ApiProperty({example: '4.9.0-rc3'})
    @Trim()
    @IsString()
    @IsNotEmpty({message: 'Укажите сборку'})
    @MaxLength(100, {message: 'Сборка: не длиннее 100 символов'})
    build: string;

    @ApiPropertyOptional({type: String, nullable: true, example: 'stage-2'})
    @IsOptional()
    @Trim()
    @IsString()
    @MaxLength(100, {message: 'Стенд: не длиннее 100 символов'})
    stand?: string | null;

}

export class UpdateDefectDto extends PartialType(CreateDefectDto, {skipNullProperties: false}) {}
