import {Injectable} from "@nestjs/common";
import {ConfigService} from "@nestjs/config";
import {PassportStrategy} from "@nestjs/passport";
import {ExtractJwt, Strategy} from "passport-jwt";
import {AccessTokenPayload, AuthUser} from "./auth.types.js";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(config: ConfigService) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
            algorithms: ['HS256'],
        });
    }

    validate(payload: AccessTokenPayload): AuthUser {
        return {id: Number(payload.sub), role: payload.role};
    }
}
