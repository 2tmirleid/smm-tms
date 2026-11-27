import {ApiProperty} from "@nestjs/swagger";
import {summaryOf, UserSummaryDto} from "../users/dto/user.summary.dto.js";
import type {AttachmentWithUrl} from "./attachment.store.js";

export class AttachmentDto {
    @ApiProperty()
    id: number;

    @ApiProperty({example: 'registry_partial_invalid.xlsx'})
    fileName: string;

    @ApiProperty({example: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
    mimeType: string;

    @ApiProperty({description: 'Байты'})
    size: number;

    @ApiProperty({type: Number, nullable: true, description: 'У вложения к результату в прогоне — индекс шага; null — ко всему'})
    stepIndex: number | null;

    @ApiProperty({type: UserSummaryDto, nullable: true})
    uploadedBy: UserSummaryDto | null;

    @ApiProperty()
    createdAt: Date;

    @ApiProperty({
        example: '/api/v1/attachments/eyJhbGciOi…',
        description: 'Ссылка от корня сервера, действует час. Картинки открываются в браузере, остальное скачивается; ?download — скачать всегда',
    })
    url: string;

    static from({attachment, url}: AttachmentWithUrl): AttachmentDto {
        return {
            id: attachment.id,
            fileName: attachment.fileName,
            mimeType: attachment.mimeType,
            size: attachment.size,
            stepIndex: attachment.stepIndex,
            uploadedBy: summaryOf(attachment.uploadedBy),
            createdAt: attachment.createdAt,
            url,
        };
    }
}
