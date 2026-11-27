import {createParamDecorator, ExecutionContext, SetMetadata} from "@nestjs/common";
import {Reflector} from "@nestjs/core";
import {Request} from "express";
import {UserRole} from "../entities/user.entity.js";
import {AuthUser} from "./auth.types.js";

export const IS_PUBLIC_KEY = 'isPublic';

/** Эндпоинт доступен без access-токена. По умолчанию все эндпоинты закрыты. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Эндпоинт доступен только перечисленным ролям */
export const Roles = Reflector.createDecorator<UserRole[]>();

export const CurrentUser = createParamDecorator(
    (_data: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<Request>().user as AuthUser,
);
