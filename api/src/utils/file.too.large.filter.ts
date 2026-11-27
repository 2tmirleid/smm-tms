import {ArgumentsHost, Catch, ExceptionFilter, PayloadTooLargeException} from "@nestjs/common";
import {Response} from "express";

/**
 * Multer обрывает слишком большой файл ещё до пайпов с ошибкой «File too large» — отвечаем по-русски.
 * Подключается к эндпоинту загрузки: @UseFilters(new FileTooLargeFilter('Аватар больше 5 МБ'))
 */
@Catch(PayloadTooLargeException)
export class FileTooLargeFilter implements ExceptionFilter {
    constructor(private readonly message: string) {}

    catch(exception: PayloadTooLargeException, host: ArgumentsHost) {
        const status = exception.getStatus();
        host.switchToHttp().getResponse<Response>().status(status).json({
            statusCode: status,
            message: this.message,
            error: 'Payload Too Large',
        });
    }
}
