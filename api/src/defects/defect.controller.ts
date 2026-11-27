import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseIntPipe,
    Patch,
    Post,
    UploadedFile,
    UseInterceptors,
} from "@nestjs/common";
import {FileInterceptor} from "@nestjs/platform-express";
import {
    ApiBearerAuth,
    ApiBody,
    ApiConsumes,
    ApiCreatedResponse,
    ApiNoContentResponse,
    ApiOkResponse,
    ApiTags,
} from "@nestjs/swagger";
import {AttachmentDto} from "../attachments/attachment.dto.js";
import {ATTACHMENT_UPLOAD} from "../attachments/attachment.storage.js";
import type {UploadedAttachment} from "../attachments/attachment.store.js";
import {CurrentUser} from "../auth/auth.decorators.js";
import type {AuthUser} from "../auth/auth.types.js";
import {CommentDto, SaveCommentDto} from "../utils/comment.dto.js";
import {DefectCommentService} from "./defect.comment.service.js";
import {DefectService} from "./defect.service.js";
import {DefectDto, DefectListItemDto} from "./dto/defect.dto.js";
import {CreateDefectDto, UpdateDefectDto} from "./dto/defect.input.dto.js";

@ApiTags('defects')
@ApiBearerAuth('JWT-auth')
@Controller('projects/:key/defects')
export class DefectController {
    constructor(
        private readonly defectService: DefectService,
        private readonly commentService: DefectCommentService,
    ) {}

    @Get()
    @ApiOkResponse({type: DefectListItemDto, isArray: true, description: 'От новых к старым'})
    async list(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
    ): Promise<DefectListItemDto[]> {
        return (await this.defectService.list(key, user)).map((summary) => DefectListItemDto.from(summary));
    }

    @Post()
    @ApiCreatedResponse({type: DefectDto})
    async create(@CurrentUser() user: AuthUser, @Param('key') key: string, @Body() dto: CreateDefectDto): Promise<DefectDto> {
        return DefectDto.fromDetails(await this.defectService.create(key, user, dto));
    }

    @Get(':number')
    @ApiOkResponse({type: DefectDto})
    async findOne(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('number', ParseIntPipe) number: number,
    ): Promise<DefectDto> {
        return DefectDto.fromDetails(await this.defectService.findOne(key, user, number));
    }

    @Patch(':number')
    @ApiOkResponse({type: DefectDto})
    async update(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('number', ParseIntPipe) number: number,
        @Body() dto: UpdateDefectDto,
    ): Promise<DefectDto> {
        return DefectDto.fromDetails(await this.defectService.update(key, user, number, dto));
    }

    @Delete(':number')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse()
    remove(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('number', ParseIntPipe) number: number): Promise<void> {
        return this.defectService.remove(key, user, number);
    }

    @Post(':number/attachments')
    @UseInterceptors(FileInterceptor('file', ATTACHMENT_UPLOAD))
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            properties: {file: {type: 'string', format: 'binary', description: 'Любой файл без ограничения размера'}},
            required: ['file'],
        },
    })
    @ApiCreatedResponse({type: AttachmentDto})
    async upload(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('number', ParseIntPipe) number: number,
        @UploadedFile() file: UploadedAttachment | undefined,
    ): Promise<AttachmentDto> {
        return AttachmentDto.from(await this.defectService.uploadAttachment(key, user, number, file));
    }

    @Delete(':number/attachments/:id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse()
    removeAttachment(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('number', ParseIntPipe) number: number,
        @Param('id', ParseIntPipe) id: number,
    ): Promise<void> {
        return this.defectService.removeAttachment(key, user, number, id);
    }

    @Get(':number/comments')
    @ApiOkResponse({type: CommentDto, isArray: true, description: 'От старых к новым'})
    async comments(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('number', ParseIntPipe) number: number,
    ): Promise<CommentDto[]> {
        return (await this.commentService.list(key, user, number)).map((comment) => CommentDto.from(comment));
    }

    @Post(':number/comments')
    @ApiCreatedResponse({type: CommentDto})
    async addComment(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('number', ParseIntPipe) number: number,
        @Body() dto: SaveCommentDto,
    ): Promise<CommentDto> {
        return CommentDto.from(await this.commentService.create(key, user, number, dto.body));
    }

    @Patch(':number/comments/:id')
    @ApiOkResponse({type: CommentDto})
    async editComment(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('number', ParseIntPipe) number: number,
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: SaveCommentDto,
    ): Promise<CommentDto> {
        return CommentDto.from(await this.commentService.update(key, user, number, id, dto.body));
    }

    @Delete(':number/comments/:id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse()
    removeComment(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('number', ParseIntPipe) number: number,
        @Param('id', ParseIntPipe) id: number,
    ): Promise<void> {
        return this.commentService.remove(key, user, number, id);
    }
}
