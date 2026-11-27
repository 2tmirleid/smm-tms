import {
    IsOptional,
    IsString,
    MaxLength,
    IsObject,
    IsArray,
    IsBoolean,
    IsInt,
    Min,
    ArrayMaxSize,
} from "class-validator";
export class SaveNoteDto {
    @IsOptional() @IsString() @MaxLength(255) title?: string;
    @IsOptional() @IsObject() content?: any;
    @IsOptional() @IsString() @MaxLength(255) folder?: string | null;
    @IsOptional()
    @IsArray()
    @ArrayMaxSize(50)
    @IsString({each: true})
    @MaxLength(50, {each: true})
    tags?: string[];
    @IsOptional() @IsBoolean() pinned?: boolean;
    @IsOptional() @IsBoolean() trashed?: boolean;
    @IsOptional() @IsInt() @Min(0) revision?: number;
}

export class NoteFolderDto {
    @IsString() @MaxLength(255) name: string;
}
