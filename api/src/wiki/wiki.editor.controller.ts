import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseIntPipe,
    Post,
    Put,
    UploadedFile,
    UseInterceptors,
} from "@nestjs/common";
import {FileInterceptor} from "@nestjs/platform-express";
import {ApiBearerAuth, ApiBody, ApiConsumes, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags} from "@nestjs/swagger";
import {AttachmentDto} from "../attachments/attachment.dto.js";
import {ATTACHMENT_UPLOAD} from "../attachments/attachment.storage.js";
import type {UploadedAttachment} from "../attachments/attachment.store.js";
import {CurrentUser} from "../auth/auth.decorators.js";
import type {AuthUser} from "../auth/auth.types.js";
import {DefectDto, DefectListItemDto} from "../defects/dto/defect.dto.js";
import {PublishWikiPageDto, SaveWikiDraftDto, WikiDraftSavedDto, WikiVersionDto, WikiVersionSummaryDto} from "./dto/wiki.editor.dto.js";
import {WikiPageDto} from "./dto/wiki.page.dto.js";
import {WikiEditorService} from "./wiki.editor.service.js";
import {WikiEmbedService} from "./wiki.embed.service.js";

@ApiTags('wiki')
@ApiBearerAuth('JWT-auth')
@Controller('projects/:key/wiki/pages/:id')
export class WikiEditorController {
    constructor(private readonly editorService: WikiEditorService) {}

    @Put('draft')
    @ApiOkResponse({type: WikiDraftSavedDto, description: 'Автосохранение редактора: автор, владелец, лид или админ'})
    async saveDraft(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: SaveWikiDraftDto,
    ): Promise<WikiDraftSavedDto> {
        return {draftSavedAt: await this.editorService.saveDraft(key, user, id, dto)};
    }

    @Delete('draft')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse({description: 'Отменить правку'})
    discardDraft(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.editorService.discardDraft(key, user, id);
    }

    @Post('publish')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({type: WikiPageDto, description: 'Новая версия, если изменились название или текст; черновик очищается'})
    async publish(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: PublishWikiPageDto,
    ): Promise<WikiPageDto> {
        return WikiPageDto.fromDetails(await this.editorService.publish(key, user, id, dto));
    }

    @Get('versions')
    @ApiOkResponse({type: WikiVersionSummaryDto, isArray: true, description: 'От новых к старым'})
    async versions(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('id', ParseIntPipe) id: number): Promise<WikiVersionSummaryDto[]> {
        return (await this.editorService.versionList(key, user, id)).map((version) => WikiVersionSummaryDto.from(version));
    }

    @Get('versions/:version')
    @ApiOkResponse({type: WikiVersionDto})
    async version(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('id', ParseIntPipe) id: number,
        @Param('version', ParseIntPipe) version: number,
    ): Promise<WikiVersionDto> {
        return WikiVersionDto.fromVersion(await this.editorService.version(key, user, id, version));
    }

    @Post('attachments')
    @UseInterceptors(FileInterceptor('file', ATTACHMENT_UPLOAD))
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            properties: {file: {type: 'string', format: 'binary', description: 'Любой файл без ограничения размера; картинку можно вставить в текст'}},
            required: ['file'],
        },
    })
    @ApiCreatedResponse({type: AttachmentDto})
    async upload(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('id', ParseIntPipe) id: number,
        @UploadedFile() file: UploadedAttachment | undefined,
    ): Promise<AttachmentDto> {
        return AttachmentDto.from(await this.editorService.uploadAttachment(key, user, id, file));
    }

    @Delete('attachments/:attachmentId')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse()
    removeAttachment(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('id', ParseIntPipe) id: number,
        @Param('attachmentId', ParseIntPipe) attachmentId: number,
    ): Promise<void> {
        return this.editorService.removeAttachment(key, user, id, attachmentId);
    }
}

@ApiTags('wiki')
@ApiBearerAuth('JWT-auth')
@Controller('projects/:key/wiki/embeds')
export class WikiEmbedController {
    constructor(private readonly embedService: WikiEmbedService) {}

    @Get('defects')
    @ApiOkResponse({type: [DefectListItemDto], description: 'Дефекты проекта для блока дефектов'})
    async defects(@CurrentUser() user: AuthUser, @Param('key') key: string): Promise<DefectListItemDto[]> {
        return (await this.embedService.defects(key, user)).map((summary) => DefectListItemDto.from(summary));
    }

    @Get('defects/:number')
    @ApiOkResponse({type: DefectDto})
    async defect(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('number', ParseIntPipe) number: number): Promise<DefectDto> {
        return DefectDto.fromDetails(await this.embedService.defect(key, user, number));
    }


}
