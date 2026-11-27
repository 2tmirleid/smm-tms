import {forwardRef, Module} from "@nestjs/common";
import {NotificationModule} from "../notifications/notification.module.js";
import {TypeOrmModule} from "@nestjs/typeorm";
import {ProjectEntity} from "../entities/project.entity.js";
import {ProjectMemberEntity} from "../entities/project.member.entity.js";
import {UserEntity} from "../entities/user.entity.js";
import {AvatarStorage} from "../users/avatar.storage.js";
import {ProjectAccess} from "./project.access.js";
import {ProjectController} from "./project.controller.js";
import {ProjectMemberController} from "./project.member.controller.js";
import {ProjectMemberService} from "./project.member.service.js";
import {ProjectService} from "./project.service.js";

@Module({
    imports: [
        TypeOrmModule.forFeature([ProjectEntity, ProjectMemberEntity, UserEntity]),
        forwardRef(() => NotificationModule),
    ],
    controllers: [ProjectController, ProjectMemberController],
    providers: [ProjectService, ProjectMemberService, ProjectAccess, AvatarStorage],
    exports: [ProjectAccess]
})
export class ProjectModule {}
