import {Module} from "@nestjs/common";
import {TypeOrmModule} from "@nestjs/typeorm";
import {AttachmentEntity} from "../entities/attachment.entity.js";
import {AttachmentDownloadController} from "./attachment.download.controller.js";
import {AttachmentLinks} from "./attachment.links.js";
import {AttachmentStorage} from "./attachment.storage.js";
import {AttachmentStore} from "./attachment.store.js";

/** Файлы вложений: хранение на диске, подписанные ссылки и скачивание. Чьи это файлы — решают сценарии и прогоны */
@Module({
    imports: [TypeOrmModule.forFeature([AttachmentEntity])],
    controllers: [AttachmentDownloadController],
    providers: [AttachmentStorage, AttachmentLinks, AttachmentStore],
    exports: [AttachmentStore, AttachmentStorage],
})
export class AttachmentModule {}
