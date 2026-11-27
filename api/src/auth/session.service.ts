import {createHash, randomBytes, randomUUID} from "node:crypto";
import {Injectable, UnauthorizedException} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {isUUID} from "class-validator";
import {LessThan, Repository} from "typeorm";
import {RefreshSessionEntity} from "../entities/refresh.session.entity.js";
import {UserEntity} from "../entities/user.entity.js";
import {PREVIOUS_TOKEN_GRACE_MS, SESSION_TTL_MS} from "./auth.constants.js";
import {IssuedRefreshToken} from "./auth.types.js";

export interface RotationResult {
    user: UserEntity;
    /** Отсутствует, если токен уже повернул параллельный запрос: клиент получит новый из его ответа */
    refreshToken?: IssuedRefreshToken;
}

interface ValidSession {
    session: RefreshSessionEntity;
    secretHash: string;
}

@Injectable()
export class SessionService {
    constructor(
        @InjectRepository(RefreshSessionEntity) private readonly sessions: Repository<RefreshSessionEntity>,
    ) {}

    async create(user: UserEntity, rememberMe: boolean): Promise<IssuedRefreshToken> {
        await this.sessions.delete({user: {id: user.id}, expiresAt: LessThan(new Date())});

        const secret = generateSecret();
        const session = await this.sessions.save(this.sessions.create({
            id: randomUUID(),
            user,
            tokenHash: sha256(secret),
            rememberMe,
            expiresAt: calculateExpiresAt(rememberMe),
        }));
        return {token: `${session.id}.${secret}`, expiresAt: session.expiresAt};
    }

    /** Меняет refresh-токен на новый и продлевает сессию */
    async rotate(token: string | undefined): Promise<RotationResult> {
        const valid = await this.findValid(token);
        if (!valid) throw new UnauthorizedException();

        const {session, secretHash} = valid;
        if (secretHash !== session.tokenHash) return {user: session.user};

        const secret = generateSecret();
        const expiresAt = calculateExpiresAt(session.rememberMe);
        // Условие по token_hash: из параллельных запросов с одним токеном повернёт его только один
        const {affected} = await this.sessions.update(
            {id: session.id, tokenHash: secretHash},
            {tokenHash: sha256(secret), previousTokenHash: secretHash, rotatedAt: new Date(), expiresAt},
        );
        if (!affected) return {user: session.user};

        return {user: session.user, refreshToken: {token: `${session.id}.${secret}`, expiresAt}};
    }

    async revoke(token: string | undefined): Promise<void> {
        const valid = await this.findValid(token);
        if (valid) await this.sessions.delete({id: valid.session.id});
    }

    private async findValid(token: string | undefined): Promise<ValidSession | null> {
        const [id, secret] = token?.split('.') ?? [];
        if (!secret || !isUUID(id)) return null;

        const session = await this.sessions.findOne({where: {id}, relations: {user: true}});
        if (!session || session.expiresAt <= new Date()) return null;

        const secretHash = sha256(secret);
        const isCurrent = secretHash === session.tokenHash;
        const isRecentPrevious = secretHash === session.previousTokenHash
            && session.rotatedAt !== null
            && Date.now() - session.rotatedAt.getTime() < PREVIOUS_TOKEN_GRACE_MS;

        return isCurrent || isRecentPrevious ? {session, secretHash} : null;
    }
}

function generateSecret(): string {
    return randomBytes(32).toString('base64url');
}

function sha256(value: string): string {
    return createHash('sha256').update(value).digest('hex');
}

function calculateExpiresAt(rememberMe: boolean): Date {
    const ttl = rememberMe ? SESSION_TTL_MS.rememberMe : SESSION_TTL_MS.default;
    return new Date(Date.now() + ttl);
}
