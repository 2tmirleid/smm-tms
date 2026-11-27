import {Module} from "@nestjs/common";
import {ConfigService} from "@nestjs/config";
import {APP_GUARD} from "@nestjs/core";
import {JwtModule} from "@nestjs/jwt";
import {PassportModule} from "@nestjs/passport";
import {ThrottlerModule} from "@nestjs/throttler";
import {TypeOrmModule} from "@nestjs/typeorm";
import {RefreshSessionEntity} from "../entities/refresh.session.entity.js";
import {UserModule} from "../users/user.module.js";
import {ACCESS_TOKEN_TTL, LOGIN_RATE_LIMIT} from "./auth.constants.js";
import {AuthController} from "./auth.controller.js";
import {AuthService} from "./auth.service.js";
import {JwtAuthGuard} from "./guards/jwt.auth.guard.js";
import {RolesGuard} from "./guards/roles.guard.js";
import {JwtStrategy} from "./jwt.strategy.js";
import {RefreshCookie} from "./refresh.cookie.js";
import {SessionService} from "./session.service.js";

@Module({
    imports: [
        UserModule,
        PassportModule,
        TypeOrmModule.forFeature([RefreshSessionEntity]),
        JwtModule.registerAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
                signOptions: {expiresIn: ACCESS_TOKEN_TTL},
            }),
        }),
        ThrottlerModule.forRoot({
            throttlers: [LOGIN_RATE_LIMIT],
            errorMessage: 'Слишком много попыток входа. Попробуйте через минуту',
        }),
    ],
    controllers: [AuthController],
    providers: [
        AuthService,
        SessionService,
        RefreshCookie,
        JwtStrategy,
        // Порядок важен: сначала аутентификация, потом проверка роли
        {provide: APP_GUARD, useClass: JwtAuthGuard},
        {provide: APP_GUARD, useClass: RolesGuard},
    ],
})
export class AuthModule {}
