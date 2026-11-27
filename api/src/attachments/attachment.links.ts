import {createHmac} from "node:crypto";
import {Injectable} from "@nestjs/common";
import {ConfigService} from "@nestjs/config";
import {JwtService} from "@nestjs/jwt";
import {API_PREFIX} from "../app.constants.js";

const LINK_TTL = '1h';

/**
 * Подписанные ссылки на вложения: браузер открывает их сам (картинка в <img>, скачивание файла любого размера),
 * а заголовок с access-токеном так не передать. Ссылка ведёт на один файл и живёт час.
 */
@Injectable()
export class AttachmentLinks {
    private readonly jwt: JwtService;

    constructor(config: ConfigService) {
        // Свой ключ, производный от секрета access-токенов: ссылку нельзя выдать за access-токен и наоборот
        const secret = createHmac('sha256', config.getOrThrow<string>('JWT_ACCESS_SECRET')).update('attachment-links').digest('hex');
        this.jwt = new JwtService({secret, signOptions: {expiresIn: LINK_TTL}});
    }

    /** Путь от корня сервера: /api/v1/attachments/<токен> */
    async urlFor(attachmentId: number): Promise<string> {
        const token = await this.jwt.signAsync({sub: String(attachmentId)});
        return `/${API_PREFIX}/attachments/${token}`;
    }

    /** ID вложения из ссылки; null — ссылка поддельная или устарела */
    async verify(token: string): Promise<number | null> {
        try {
            const payload = await this.jwt.verifyAsync<{sub: string}>(token);
            return Number(payload.sub);
        } catch {
            return null;
        }
    }
}
