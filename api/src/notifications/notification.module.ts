import {forwardRef, Module} from "@nestjs/common";
import {TypeOrmModule} from "@nestjs/typeorm";
import {TaskEntity} from "../entities/task.entity.js";
import {DefectEntity} from "../entities/defect.entity.js";
import {NotificationEntity} from "../entities/notification.entity.js";
import {ProjectEntity} from "../entities/project.entity.js";
import {UserEntity} from "../entities/user.entity.js";
import {WatchEntity} from "../entities/watch.entity.js";
import {WikiPageEntity} from "../entities/wiki.page.entity.js";
import {ProjectModule} from "../projects/project.module.js";
import {NotificationController, WatchController} from "./notification.controller.js";
import {NotificationEvents} from "./notification.events.js";
import {NotificationService} from "./notification.service.js";
import {WatchService} from "./watch.service.js";
import {WatchSubjects} from "./watch.subjects.js";
import {WikiReviewReminder} from "./wiki.review.reminder.js";

/** Уведомления и отслеживание. Разделы TMS сообщают о событиях через NotificationEvents */
@Module({
    imports: [
        TypeOrmModule.forFeature([NotificationEntity, WatchEntity, UserEntity, ProjectEntity, TaskEntity, DefectEntity, WikiPageEntity]),
        forwardRef(() => ProjectModule),
    ],
    controllers: [NotificationController, WatchController],
    providers: [NotificationService, NotificationEvents, WatchService, WatchSubjects, WikiReviewReminder],
    exports: [NotificationEvents, NotificationService],
})
export class NotificationModule {}
