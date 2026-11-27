import {FileInterceptor} from "@nestjs/platform-express";
import {ATTACHMENT_UPLOAD} from "../attachments/attachment.storage.js";
import type {UploadedAttachment} from "../attachments/attachment.store.js";
import {
    Body,
    UploadedFile,
    UseInterceptors,
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Param,
    ParseIntPipe,
} from "@nestjs/common";
import {CurrentUser} from "../auth/auth.decorators.js";
import type {AuthUser} from "../auth/auth.types.js";
import {SaveNoteDto, NoteFolderDto} from "./notes.dto.js";
import {NotesService} from "./notes.service.js";
@Controller("projects/:key/notes")
export class NotesController {
    constructor(private readonly service: NotesService) {}
    @Get()
    list(@Param("key") key: string, @CurrentUser() user: AuthUser) {
        return this.service.list(key, user);
    }
    @Post()
    create(
        @Param("key") key: string,
        @CurrentUser() user: AuthUser,
        @Body() dto: SaveNoteDto,
    ) {
        return this.service.create(key, user, dto);
    }
    @Get("folders")
    folders(@Param("key") key: string, @CurrentUser() user: AuthUser) {
        return this.service.listFolders(key, user);
    }
    @Post("folders")
    folder(
        @Param("key") key: string,
        @CurrentUser() user: AuthUser,
        @Body() dto: NoteFolderDto,
    ) {
        return this.service.createFolder(key, user, dto.name);
    }
    @Patch("folders/:id")
    renameFolder(
        @Param("key") key: string,
        @CurrentUser() user: AuthUser,
        @Param("id", ParseIntPipe) id: number,
        @Body() dto: NoteFolderDto,
    ) {
        return this.service.renameFolder(key, user, id, dto.name);
    }
    @Delete("folders/:id")
    deleteFolder(
        @Param("key") key: string,
        @CurrentUser() user: AuthUser,
        @Param("id", ParseIntPipe) id: number,
    ) {
        return this.service.deleteFolder(key, user, id);
    }
    @Get(":id/attachments")
    attachments(@Param("key") key: string, @CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number) {
        return this.service.listAttachments(key, user, id);
    }
    @Post(":id/attachments")
    @UseInterceptors(FileInterceptor("file", ATTACHMENT_UPLOAD))
    upload(@Param("key") key: string, @CurrentUser() user: AuthUser,
        @Param("id", ParseIntPipe) id: number, @UploadedFile() file: UploadedAttachment | undefined) {
        return this.service.uploadAttachment(key, user, id, file);
    }
    @Get(":id")
    get(
        @Param("key") key: string,
        @CurrentUser() user: AuthUser,
        @Param("id", ParseIntPipe) id: number,
    ) {
        return this.service.get(key, user, id);
    }
    @Patch(":id")
    save(
        @Param("key") key: string,
        @CurrentUser() user: AuthUser,
        @Param("id", ParseIntPipe) id: number,
        @Body() dto: SaveNoteDto,
    ) {
        return this.service.save(key, user, id, dto);
    }
    @Delete(":id")
    remove(
        @Param("key") key: string,
        @CurrentUser() user: AuthUser,
        @Param("id", ParseIntPipe) id: number,
    ) {
        return this.service.remove(key, user, id);
    }
}
