import {Module} from "@nestjs/common";
import {TypeOrmModule} from "@nestjs/typeorm";
import {AttachmentModule} from "../attachments/attachment.module.js";
import {AttachmentEntity} from "../entities/attachment.entity.js";
import {DefectCommentEntity} from "../entities/defect.comment.entity.js";
import {DefectEntity} from "../entities/defect.entity.js";
import {DefectStatusChangeEntity} from "../entities/defect.status.change.entity.js";
import {NotificationModule} from "../notifications/notification.module.js";
import {ProjectModule} from "../projects/project.module.js";
import {DefectCommentService} from "./defect.comment.service.js";
import {DefectController} from "./defect.controller.js";
import {DefectService} from "./defect.service.js";

@Module({
    imports: [
        TypeOrmModule.forFeature([
            DefectEntity,
            DefectStatusChangeEntity,
            DefectCommentEntity,
            AttachmentEntity,
        ]),
        ProjectModule,
        NotificationModule,
        AttachmentModule,
    ],
    controllers: [DefectController],
    providers: [DefectService, DefectCommentService],
    // Живые блоки в вики (WikiEmbedService) читают через тот же сервис
    exports: [DefectService],
})
export class DefectModule {}
