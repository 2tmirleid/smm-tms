import {ValidationPipe} from "@nestjs/common";
import {NestExpressApplication} from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import {json} from "express";
import {API_PREFIX} from "./app.constants.js";
import {AVATAR_DIR, AVATAR_URL_PREFIX} from "./users/avatar.storage.js";

/** Настройка приложения, общая для main.ts и e2e-тестов: тесты проверяют ту же конфигурацию, что работает в бою */
export function configureApp(app: NestExpressApplication): NestExpressApplication {
    app.setGlobalPrefix(API_PREFIX);
    app.use(cookieParser());
    const planningJson = json({limit: '1mb'});
    // Nest ищет jsonParser по имени. Обёртка сохраняет стандартный парсер для остальных маршрутов.
    const parsePlanningJson: typeof planningJson = (req, res, next) => planningJson(req, res, next);
    app.use(`/${API_PREFIX}/projects/:key/planning`, parsePlanningJson);

    // Статикой — только аватары: вложения сценариев отдаются по подписанным ссылкам после проверки прав.
    // Имена аватаров уникальны (UUID), поэтому их можно кешировать навсегда
    app.useStaticAssets(AVATAR_DIR, {
        prefix: `${AVATAR_URL_PREFIX}/`,
        maxAge: '1y',
        immutable: true,
        setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
    });

    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
            transformOptions: {
                enableImplicitConversion: true,
            },
        }),
    );

    return app;
}
