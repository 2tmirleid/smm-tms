import {ArgumentsHost, BadRequestException, Catch, ExceptionFilter} from '@nestjs/common';
import {Request, Response} from 'express';

@Catch(BadRequestException)
export class BadRequestLoggingFilter implements ExceptionFilter {
    catch(exception: BadRequestException, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const req = ctx.getRequest<Request>();
        const res = ctx.getResponse<Response>();
        // Исходное тело ответа: у ValidationPipe в message — список всех нарушенных правил
        const body = exception.getResponse();

        console.warn(`BadRequest on ${req.method} ${req.url}:`, JSON.stringify(body));

        res.status(exception.getStatus()).json(body);
    }
}
