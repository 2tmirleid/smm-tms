import {NestFactory} from "@nestjs/core";
import * as date from "./utils/date.js";
import {AppModule} from "./app.module.js";
import {BadRequestLoggingFilter} from "./utils/bad.request.logging.filter.js";
import {DocumentBuilder, SwaggerModule} from "@nestjs/swagger";
import * as process from "node:process";
import {NestExpressApplication} from "@nestjs/platform-express";
import {configureApp} from "./app.setup.js";


async function start() {
    const PORT = process.env.PORT || 8080;
    const HOST = process.env.HOST || 'localhost';

    const app = await NestFactory.create<NestExpressApplication>(AppModule);

    app.enableCors({
        origin: ['http://localhost:5173'],
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
        allowedHeaders: 'Content-Type, Accept, Authorization',
        credentials: true,
        preflightContinue: false,
        optionsSuccessStatus: 204,
    });

    // За обратным прокси (nginx в docker-compose): сколько прокси впереди. Без этого req.ip — адрес прокси,
    // и лимит входов (ThrottlerGuard) делят все пользователи сразу
    if (process.env.TRUST_PROXY) {
        app.set('trust proxy', Number(process.env.TRUST_PROXY));
    }

    configureApp(app);

    if (process.env.IS_PROD === 'false') {
        app.useGlobalFilters(new BadRequestLoggingFilter());
    }

    const config = new DocumentBuilder()
        .setTitle('smm_tms API v1')
        .setDescription('smm_tms REST API')
        .setVersion('1.0')
        .addBearerAuth(
            {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
                name: 'Authorization',
                in: 'header',
            },
            'JWT-auth',
        )
        .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);

    await app.listen(PORT, () => {
        console.log(`[${date.DateNow.dateNow}] :: [Application has been started]`);
    });
}

start();
