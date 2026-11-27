import {ApiPropertyOptional, PartialType} from "@nestjs/swagger";
import {ArrayMaxSize, ArrayUnique, IsArray, IsEnum, IsInt, IsNotEmpty, IsString, MaxLength, Min} from "class-validator";
import {TaskPriority, TaskStatus, TaskType} from "../entities/task.entity.js";
import {IsOmittable, Trim} from "../utils/validation.js";

export class CreateTaskDto {
    @Trim()
    @IsString()
    @IsNotEmpty({message: 'Введите название задачи'})
    @MaxLength(500)
    title: string;

    @ApiPropertyOptional({enum: TaskStatus})
    @IsOmittable()
    @IsEnum(TaskStatus)
    status?: TaskStatus;

    @ApiPropertyOptional({enum: TaskType})
    @IsOmittable()
    @IsEnum(TaskType)
    type?: TaskType;

    @ApiPropertyOptional({enum: TaskPriority})
    @IsOmittable()
    @IsEnum(TaskPriority)
    priority?: TaskPriority;

    @IsOmittable()
    @IsString()
    @MaxLength(20_000)
    description?: string;

    @IsOmittable()
    @IsArray()
    @ArrayMaxSize(100)
    @ArrayUnique()
    @IsInt({each: true})
    @Min(1, {each: true})
    assigneeIds?: number[];
}

export class UpdateTaskDto extends PartialType(CreateTaskDto, {skipNullProperties: false}) {}

export class TaskLinkDto {
    @IsInt()
    @Min(1)
    number: number;
}
