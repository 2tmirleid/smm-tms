import {
    Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Put, UploadedFile, UseInterceptors,
} from "@nestjs/common";
import {FileInterceptor} from "@nestjs/platform-express";
import {ApiBearerAuth, ApiConsumes, ApiTags} from "@nestjs/swagger";
import {ATTACHMENT_UPLOAD} from "../attachments/attachment.storage.js";
import type {UploadedAttachment} from "../attachments/attachment.store.js";
import {CurrentUser} from "../auth/auth.decorators.js";
import type {AuthUser} from "../auth/auth.types.js";
import {SaveCommentDto} from "../utils/comment.dto.js";
import {CreateTaskDto, TaskLinkDto, UpdateTaskDto} from "./task.dto.js";
import {TaskService} from "./task.service.js";

@ApiTags('tasks')
@ApiBearerAuth('JWT-auth')
@Controller('projects/:key/tasks')
export class TaskController {
    constructor(private readonly tasks: TaskService) {}

    @Get()
    list(@Param('key') key: string, @CurrentUser() user: AuthUser) {
        return this.tasks.list(key, user);
    }

    @Post()
    create(@Param('key') key: string, @CurrentUser() user: AuthUser, @Body() dto: CreateTaskDto) {
        return this.tasks.create(key, user, dto);
    }

    @Get(':number')
    get(@Param('key') key: string, @CurrentUser() user: AuthUser, @Param('number', ParseIntPipe) number: number) {
        return this.tasks.get(key, user, number);
    }

    @Patch(':number')
    update(@Param('key') key: string, @CurrentUser() user: AuthUser, @Param('number', ParseIntPipe) number: number, @Body() dto: UpdateTaskDto) {
        return this.tasks.update(key, user, number, dto);
    }

    @Put(':number/links')
    link(@Param('key') key: string, @CurrentUser() user: AuthUser, @Param('number', ParseIntPipe) number: number, @Body() dto: TaskLinkDto) {
        return this.tasks.link(key, user, number, dto.number, true);
    }

    @Delete(':number/links/:other')
    unlink(@Param('key') key: string, @CurrentUser() user: AuthUser, @Param('number', ParseIntPipe) number: number, @Param('other', ParseIntPipe) other: number) {
        return this.tasks.link(key, user, number, other, false);
    }

    @Get(':number/attachments')
    attachments(@Param('key') key: string, @CurrentUser() user: AuthUser, @Param('number', ParseIntPipe) number: number) {
        return this.tasks.listAttachments(key, user, number);
    }

    @Post(':number/attachments')
    @UseInterceptors(FileInterceptor('file', ATTACHMENT_UPLOAD))
    @ApiConsumes('multipart/form-data')
    upload(@Param('key') key: string, @CurrentUser() user: AuthUser, @Param('number', ParseIntPipe) number: number, @UploadedFile() file: UploadedAttachment | undefined) {
        return this.tasks.upload(key, user, number, file);
    }

    @Delete(':number/attachments/:id')
    @HttpCode(204)
    removeAttachment(@Param('key') key: string, @CurrentUser() user: AuthUser, @Param('number', ParseIntPipe) number: number, @Param('id', ParseIntPipe) id: number) {
        return this.tasks.removeAttachment(key, user, number, id);
    }

    @Get(':number/comments')
    comments(@Param('key') key: string, @CurrentUser() user: AuthUser, @Param('number', ParseIntPipe) number: number) {
        return this.tasks.listComments(key, user, number);
    }

    @Post(':number/comments')
    addComment(@Param('key') key: string, @CurrentUser() user: AuthUser, @Param('number', ParseIntPipe) number: number, @Body() dto: SaveCommentDto) {
        return this.tasks.addComment(key, user, number, dto.body);
    }

    @Patch(':number/comments/:id')
    editComment(@Param('key') key: string, @CurrentUser() user: AuthUser, @Param('number', ParseIntPipe) number: number, @Param('id', ParseIntPipe) id: number, @Body() dto: SaveCommentDto) {
        return this.tasks.editComment(key, user, number, id, dto.body);
    }

    @Delete(':number/comments/:id')
    @HttpCode(204)
    removeComment(@Param('key') key: string, @CurrentUser() user: AuthUser, @Param('number', ParseIntPipe) number: number, @Param('id', ParseIntPipe) id: number) {
        return this.tasks.removeComment(key, user, number, id);
    }
}
