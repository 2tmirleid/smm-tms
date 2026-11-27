import {Injectable} from "@nestjs/common";
import {ConfigService} from "@nestjs/config";
import {CookieOptions, Request, Response} from "express";
import {API_PREFIX} from "../app.constants.js";
import {REFRESH_COOKIE_NAME} from "./auth.constants.js";
import {IssuedRefreshToken} from "./auth.types.js";

@Injectable()
export class RefreshCookie {
    private readonly options: CookieOptions;

    constructor(config: ConfigService) {
        this.options = {
            httpOnly: true,
            sameSite: 'strict',
            secure: config.get('IS_PROD') === 'true',
            // Браузер отправляет cookie только в эндпоинты авторизации, а не с каждым запросом к API
            path: `/${API_PREFIX}/auth`,
        };
    }

    read(req: Request): string | undefined {
        return req.cookies?.[REFRESH_COOKIE_NAME];
    }

    write(res: Response, {token, expiresAt}: IssuedRefreshToken): void {
        res.cookie(REFRESH_COOKIE_NAME, token, {...this.options, expires: expiresAt});
    }

    clear(res: Response): void {
        res.clearCookie(REFRESH_COOKIE_NAME, this.options);
    }
}
