import type {Request} from "express";

/**
 * Адрес сайта TMS для ссылок в выгружаемых файлах. APP_URL — если сайт открывают не там, где API;
 * иначе — страница, с которой выгрузили (Referer: в разработке сайт и API на разных портах), иначе — адрес запроса
 * (в сборке сайт и API на одном домене за nginx, протокол — из X-Forwarded-Proto при TRUST_PROXY)
 */
export function webOrigin(request: Request): string {
    const configured = process.env.APP_URL?.trim();
    if (configured) return configured.replace(/\/+$/, '');
    const referer = request.get('referer');
    if (referer) {
        try {
            return new URL(referer).origin;
        } catch {
            // битый Referer — берём адрес запроса
        }
    }
    return `${request.protocol}://${request.get('host')}`;
}
