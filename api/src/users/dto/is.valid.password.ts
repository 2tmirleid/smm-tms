import {applyDecorators} from "@nestjs/common";
import {ValidateBy} from "class-validator";

// Те же правила, что на клиенте (client/src/utils/validation.js).
// У каждого правила своё имя: иначе class-validator оставит только одно сообщение из нескольких @Matches.
const PASSWORD_RULES = [
    {name: 'passwordLength', message: 'Пароль: от 8 до 16 символов', test: (v: string) => v.length >= 8 && v.length <= 16},
    {name: 'passwordUppercase', message: 'Пароль: минимум 1 заглавная буква', test: (v: string) => /[A-Z]/.test(v)},
    {name: 'passwordSpecial', message: 'Пароль: минимум 1 специальный символ (!@#$%^&*)', test: (v: string) => /[!@#$%^&*]/.test(v)},
    {name: 'passwordCharset', message: 'Пароль: только латинские буквы, цифры и !@#$%^&*', test: (v: string) => /^[A-Za-z0-9!@#$%^&*]+$/.test(v)},
];

export function IsValidPassword(): PropertyDecorator {
    return applyDecorators(...PASSWORD_RULES.map(({name, message, test}) => ValidateBy({
        name,
        validator: {
            validate: (value: unknown) => typeof value === 'string' && test(value),
            defaultMessage: () => message,
        },
    })));
}
