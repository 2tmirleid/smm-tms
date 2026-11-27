import {createReadStream} from "node:fs";
import {Controller, Get, Param, Query, Res, StreamableFile} from "@nestjs/common";
import {ApiOkResponse, ApiTags} from "@nestjs/swagger";
import {create as contentDisposition} from "content-disposition";
import type {Response} from "express";
import {Public} from "../auth/auth.decorators.js";
import {AttachmentStore} from "./attachment.store.js";

// Открываются прямо в браузере; всё остальное (и SVG — в нём может быть скрипт) только скачивается
const INLINE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);

/** Файл по подписанной ссылке из AttachmentDto.url — без access-токена, его в ссылке не передать */
@ApiTags('attachments')
@Controller('attachments')
export class AttachmentDownloadController {
    constructor(private readonly store: AttachmentStore) {}

    @Public()
    @Get(':token')
    @ApiOkResponse({description: 'Содержимое файла'})
    async download(
        @Param('token') token: string,
        @Query('download') download: string | undefined,
        @Res({passthrough: true}) res: Response,
    ): Promise<StreamableFile> {
        const {attachment, path} = await this.store.resolveLink(token);
        const inline = download === undefined && INLINE_TYPES.has(attachment.mimeType);

        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
        res.setHeader('Cache-Control', 'private, max-age=3600');
        return new StreamableFile(createReadStream(path), {
            type: inline ? attachment.mimeType : 'application/octet-stream',
            disposition: contentDisposition(attachment.fileName, {type: inline ? 'inline' : 'attachment'}),
            length: attachment.size,
        });
    }
}
