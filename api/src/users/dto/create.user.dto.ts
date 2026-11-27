import {ApiProperty, ApiPropertyOptional} from "@nestjs/swagger";
import {IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, Matches, MaxLength} from "class-validator";
import {UserRole} from "../../entities/user.entity.js";
import {IsValidPassword} from "./is.valid.password.js";

export class CreateUserDto {
    @ApiProperty({example: 'name@company.ru'})
    @IsEmail({}, {message: 'Почта указана в неверном формате'})
    email: string;

    @ApiProperty({minLength: 8, maxLength: 16, description: 'Латиница, цифры и !@#$%^&*; минимум 1 заглавная и 1 спецсимвол'})
    @IsValidPassword()
    password: string;

    @ApiProperty({example: 'Валерий'})
    @IsString()
    @IsNotEmpty({message: 'Укажите имя'})
    @MaxLength(255)
    name: string;

    @ApiProperty({example: 'Кузнецов'})
    @IsString()
    @IsNotEmpty({message: 'Укажите фамилию'})
    @MaxLength(255)
    surname: string;

    @ApiPropertyOptional({example: 'vkuznetsov', description: 'Ник без @, показывается как @ник'})
    @IsOptional()
    @Matches(/^[A-Za-z0-9_]{5,32}$/, {message: 'Ник: от 5 до 32 символов — латинские буквы, цифры и _, без @'})
    username?: string;

    @ApiPropertyOptional({example: 'Ведущий инженер по тестированию'})
    @IsOptional()
    @IsString()
    @MaxLength(255)
    position?: string;

    @ApiPropertyOptional({example: 'Отдел качества'})
    @IsOptional()
    @IsString()
    @MaxLength(255)
    department?: string;

    @ApiPropertyOptional({example: 'Биллинг'})
    @IsOptional()
    @IsString()
    @MaxLength(255)
    team?: string;

    @ApiPropertyOptional({enum: UserRole, default: UserRole.User})
    @IsOptional()
    @IsEnum(UserRole)
    role?: UserRole;
}
