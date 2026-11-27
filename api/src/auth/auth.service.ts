import {ForbiddenException, Injectable, UnauthorizedException} from "@nestjs/common";
import {JwtService} from "@nestjs/jwt";
import {UserEntity} from "../entities/user.entity.js";
import {UserService} from "../users/user.service.js";
import {AccessTokenPayload, AuthTokens} from "./auth.types.js";
import {LoginDto} from "./dto/login.dto.js";
import {SessionService} from "./session.service.js";

@Injectable()
export class AuthService {
    constructor(
        private readonly userService: UserService,
        private readonly sessionService: SessionService,
        private readonly jwtService: JwtService,
    ) {}

    async login({email, password, rememberMe = false}: LoginDto): Promise<AuthTokens> {
        const user = await this.userService.findByCredentials(email, password);
        if (!user) throw new UnauthorizedException('Неверная почта или пароль');
        assertActive(user);

        return {
            accessToken: await this.signAccessToken(user),
            refreshToken: await this.sessionService.create(user, rememberMe),
        };
    }

    async refresh(refreshToken: string | undefined): Promise<AuthTokens> {
        const rotation = await this.sessionService.rotate(refreshToken);
        assertActive(rotation.user);

        return {
            accessToken: await this.signAccessToken(rotation.user),
            refreshToken: rotation.refreshToken,
        };
    }

    logout(refreshToken: string | undefined): Promise<void> {
        return this.sessionService.revoke(refreshToken);
    }

    async getCurrentUser(id: number): Promise<UserEntity> {
        const user = await this.userService.findById(id);
        if (!user) throw new UnauthorizedException();
        return user;
    }

    private signAccessToken(user: UserEntity): Promise<string> {
        const payload: AccessTokenPayload = {sub: String(user.id), role: user.role};
        return this.jwtService.signAsync(payload);
    }
}

function assertActive(user: UserEntity): void {
    if (!user.active) throw new ForbiddenException('Учётная запись отключена');
}
