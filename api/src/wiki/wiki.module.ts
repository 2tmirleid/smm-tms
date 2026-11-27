import {Module} from "@nestjs/common";
import {TypeOrmModule} from "@nestjs/typeorm";
import {AttachmentModule} from "../attachments/attachment.module.js";
import {AttachmentEntity} from "../entities/attachment.entity.js";
import {WikiCommentEntity} from "../entities/wiki.comment.entity.js";
import {WikiPageEntity} from "../entities/wiki.page.entity.js";
import {WikiPageVersionEntity} from "../entities/wiki.page.version.entity.js";
import {WikiSectionEntity} from "../entities/wiki.section.entity.js";
import {WikiTemplateEntity} from "../entities/wiki.template.entity.js";
import {DefectModule} from "../defects/defect.module.js";
import {NotificationModule} from "../notifications/notification.module.js";
import {ProjectModule} from "../projects/project.module.js";
import {WikiAccess} from "./wiki.access.js";
import {WikiCommentService} from "./wiki.comment.service.js";
import {WikiEditorController, WikiEmbedController} from "./wiki.editor.controller.js";
import {WikiEditorService} from "./wiki.editor.service.js";
import {WikiEmbedService} from "./wiki.embed.service.js";
import {WikiPageController} from "./wiki.page.controller.js";
import {WikiPageService} from "./wiki.page.service.js";
import {WikiSectionController} from "./wiki.section.controller.js";
import {WikiSectionService} from "./wiki.section.service.js";
import {WikiTemplateController} from "./wiki.template.controller.js";
import {WikiTemplateService} from "./wiki.template.service.js";

@Module({
    imports: [
        TypeOrmModule.forFeature([WikiSectionEntity, WikiPageEntity, WikiPageVersionEntity, WikiCommentEntity, WikiTemplateEntity, AttachmentEntity]),
        ProjectModule,
        NotificationModule,
        AttachmentModule,
        DefectModule,
    ],
    controllers: [WikiSectionController, WikiPageController, WikiEditorController, WikiEmbedController, WikiTemplateController],
    providers: [WikiAccess, WikiSectionService, WikiPageService, WikiCommentService, WikiEditorService, WikiEmbedService, WikiTemplateService],
})
export class WikiModule {}
