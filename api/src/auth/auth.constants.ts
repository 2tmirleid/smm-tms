const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export const ACCESS_TOKEN_TTL = '15m';

/** Срок жизни сессии, отсчитывается заново при каждом обновлении токенов */
export const SESSION_TTL_MS = {
    rememberMe: 7 * DAY_MS,
    default: DAY_MS,
};

/**
 * Сколько ещё принимается предыдущий refresh-токен после ротации. Нужно, чтобы параллельные
 * обновления (несколько вкладок после перезапуска браузера) не разлогинивали друг друга.
 */
export const PREVIOUS_TOKEN_GRACE_MS = 30_000;

export const REFRESH_COOKIE_NAME = 'refresh_token';

export const LOGIN_RATE_LIMIT = {ttl: MINUTE_MS, limit: 5};
