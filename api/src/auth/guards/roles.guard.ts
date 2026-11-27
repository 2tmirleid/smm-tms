import {CanActivate, ExecutionContext, Injectable} from "@nestjs/common";
import {Reflector} from "@nestjs/core";
import {Request} from "express";
import {Roles} from "../auth.decorators.js";
import {AuthUser} from "../auth.types.js";

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const roles = this.reflector.getAllAndOverride(Roles, [context.getHandler(), context.getClass()]);
        if (!roles) return true;

        const user = context.switchToHttp().getRequest<Request>().user as AuthUser | undefined;
        return user !== undefined && roles.includes(user.role);
    }
}
