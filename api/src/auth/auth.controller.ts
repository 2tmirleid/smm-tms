import {Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res, UseGuards} from "@nestjs/common";
import {ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiTags} from "@nestjs/swagger";
import {ThrottlerGuard} from "@nestjs/throttler";
import type {Request, Response} from "express";
import {UserDto} from "../users/dto/user.dto.js";
import {CurrentUser, Public} from "./auth.decorators.js";
import {AuthService} from "./auth.service.js";
import type {AuthTokens, AuthUser} from "./auth.types.js";
import {AccessTokenDto} from "./dto/access.token.dto.js";
import {LoginDto} from "./dto/login.dto.js";
import {RefreshCookie} from "./refresh.cookie.js";

@ApiTags('auth')
@Controller('auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService,
        private readonly refreshCookie: RefreshCookie,
    ) {}

    @Public()
    @UseGuards(ThrottlerGuard)
    @Post('login')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({type: AccessTokenDto, description: 'Refresh-токен приходит в httpOnly-cookie'})
    async login(@Body() dto: LoginDto, @Res({passthrough: true}) res: Response): Promise<AccessTokenDto> {
        return this.respondWithTokens(res, await this.authService.login(dto));
    }

    @Public()
    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({type: AccessTokenDto, description: 'Новый refresh-токен приходит в httpOnly-cookie'})
    async refresh(@Req() req: Request, @Res({passthrough: true}) res: Response): Promise<AccessTokenDto> {
        return this.respondWithTokens(res, await this.authService.refresh(this.refreshCookie.read(req)));
    }

    @Public()
    @Post('logout')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse()
    async logout(@Req() req: Request, @Res({passthrough: true}) res: Response): Promise<void> {
        await this.authService.logout(this.refreshCookie.read(req));
        this.refreshCookie.clear(res);
    }

    @ApiBearerAuth('JWT-auth')
    @Get('me')
    @ApiOkResponse({type: UserDto})
    async me(@CurrentUser() user: AuthUser): Promise<UserDto> {
        return UserDto.from(await this.authService.getCurrentUser(user.id));
    }

    private respondWithTokens(res: Response, {accessToken, refreshToken}: AuthTokens): AccessTokenDto {
        if (refreshToken) this.refreshCookie.write(res, refreshToken);
        return {accessToken};
    }
}
