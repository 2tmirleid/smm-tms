import {applyDecorators, BadRequestException, FileTypeValidator, ParseFilePipe, UseFilters, UseInterceptors} from "@nestjs/common";
import {FileInterceptor} from "@nestjs/platform-express";
import {ApiBody, ApiConsumes} from "@nestjs/swagger";
import {FileTooLargeFilter} from "../utils/file.too.large.filter.js";
import {AVATAR_MAX_SIZE, AVATAR_TYPE} from "./avatar.storage.js";

/** Загрузка аватара пользователя или проекта: файл в поле avatar, до 5 МБ */
export const AvatarUpload = () => applyDecorators(
    UseInterceptors(FileInterceptor('avatar', {limits: {fileSize: AVATAR_MAX_SIZE, files: 1}})),
    UseFilters(new FileTooLargeFilter(`Аватар больше ${AVATAR_MAX_SIZE / 1024 / 1024} МБ`)),
    ApiConsumes('multipart/form-data'),
    ApiBody({
        schema: {
            type: 'object',
            properties: {avatar: {type: 'string', format: 'binary', description: 'JPEG, PNG или GIF до 5 МБ'}},
            required: ['avatar'],
        },
    }),
);

// Тип проверяется по содержимому файла, а не по расширению или Content-Type от клиента
export const avatarFilePipe = new ParseFilePipe({
    validators: [
        new FileTypeValidator({
            fileType: AVATAR_TYPE,
            overrideMimeType: true,
            errorMessage: 'Аватар должен быть в формате JPEG, PNG или GIF',
        }),
    ],
    // Сообщения валидаторов уже на русском; без файла Nest отдаёт «File is required», его не настроить иначе
    exceptionFactory: (error) => new BadRequestException(error === 'File is required' ? 'Выберите файл' : error),
});
