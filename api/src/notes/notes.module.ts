import {AttachmentModule} from "../attachments/attachment.module.js";
import {NoteFolderEntity} from "../entities/note.folder.entity.js";
import {Module} from "@nestjs/common";
import {TypeOrmModule} from "@nestjs/typeorm";
import {ProjectModule} from "../projects/project.module.js";
import {NoteEntity} from "../entities/note.entity.js";
import {NotesService} from "./notes.service.js";
import {NotesController} from "./notes.controller.js";
@Module({
    imports: [
        TypeOrmModule.forFeature([NoteEntity, NoteFolderEntity]),
        ProjectModule,
        AttachmentModule,
    ],
    providers: [NotesService],
    controllers: [NotesController],
})
export class NotesModule {}
