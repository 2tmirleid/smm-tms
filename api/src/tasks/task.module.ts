import {Module} from "@nestjs/common";
import {TypeOrmModule} from "@nestjs/typeorm";
import {AttachmentModule} from "../attachments/attachment.module.js";
import {TaskCommentEntity} from "../entities/task.comment.entity.js";
import {TaskEntity} from "../entities/task.entity.js";
import {NotificationModule} from "../notifications/notification.module.js";
import {ProjectModule} from "../projects/project.module.js";
import {TaskController} from "./task.controller.js";
import {TaskService} from "./task.service.js";

@Module({
    imports: [TypeOrmModule.forFeature([TaskEntity, TaskCommentEntity]), ProjectModule, AttachmentModule, NotificationModule],
    controllers: [TaskController],
    providers: [TaskService],
})
export class TaskModule {}
