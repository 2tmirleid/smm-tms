import {ApiProperty, ApiPropertyOptional} from "@nestjs/swagger";
import {IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString} from "class-validator";

export class LoginDto {
    @ApiProperty({example: 'name@company.ru'})
    @IsEmail({}, {message: 'Почта указана в неверном формате'})
    email: string;

    @ApiProperty({type: String, description: 'Пароль учётной записи в виде строки JSON', example: 'your-password'})
    @IsString({message: 'Передайте пароль строкой в поле password'})
    @IsNotEmpty({message: 'Введите пароль'})
    password: string;

    @ApiPropertyOptional({default: false, description: '«Не выходить на этом компьютере»: сессия 7 дней вместо 1'})
    @IsOptional()
    @IsBoolean()
    rememberMe?: boolean;
}
