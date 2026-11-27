import {UserRole} from "../entities/user.entity.js";

/** Пользователь, извлечённый из access-токена (request.user) */
export interface AuthUser {
    id: number;
    role: UserRole;
}

export interface AccessTokenPayload {
    sub: string;
    role: UserRole;
}

export interface IssuedRefreshToken {
    token: string;
    expiresAt: Date;
}

export interface AuthTokens {
    accessToken: string;
    /** Отсутствует, если refresh-токен не менялся (см. SessionService.rotate) */
    refreshToken?: IssuedRefreshToken;
}
