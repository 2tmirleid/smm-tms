import {ApiProperty} from "@nestjs/swagger";
import {AttachmentDto} from "../../attachments/attachment.dto.js";
import {DefectSeverity, DefectStatus} from "../../entities/defect.entity.js";
import type {DefectStatusChangeEntity} from "../../entities/defect.status.change.entity.js";
import {summaryOf, UserSummaryDto} from "../../users/dto/user.summary.dto.js";
import type {DefectDetails, DefectSummary} from "../defect.service.js";

export class DefectListItemDto {
    @ApiProperty({example: 12, description: 'BUG-12'})
    number: number;

    @ApiProperty()
    title: string;

    @ApiProperty({enum: DefectSeverity})
    severity: DefectSeverity;

    @ApiProperty({enum: DefectStatus})
    status: DefectStatus;


    @ApiProperty({example: '4.9.0-rc3'})
    build: string;

    @ApiProperty({type: String, nullable: true})
    stand: string | null;

    @ApiProperty({type: UserSummaryDto, nullable: true, description: 'Кто завёл'})
    createdBy: UserSummaryDto | null;

    @ApiProperty()
    createdAt: Date;

    @ApiProperty()
    updatedAt: Date;


    static from({defect}: DefectSummary): DefectListItemDto {
        return {
            number: defect.number,
            title: defect.title,
            severity: defect.severity,
            status: defect.status,
            build: defect.build,
            stand: defect.stand,
            createdBy: summaryOf(defect.createdBy),
            createdAt: defect.createdAt,
            updatedAt: defect.updatedAt,
        };
    }
}

export class DefectStatusChangeDto {
    @ApiProperty({enum: DefectStatus, nullable: true, description: 'null — дефект заведён'})
    from: DefectStatus | null;

    @ApiProperty({enum: DefectStatus})
    to: DefectStatus;

    @ApiProperty({type: UserSummaryDto, nullable: true})
    author: UserSummaryDto | null;

    @ApiProperty()
    createdAt: Date;

    static from(change: DefectStatusChangeEntity): DefectStatusChangeDto {
        return {from: change.from, to: change.to, author: summaryOf(change.author), createdAt: change.createdAt};
    }
}

export class DefectDto extends DefectListItemDto {
    @ApiProperty({type: String, nullable: true, description: 'Markdown'})
    preconditions: string | null;

    @ApiProperty({type: String, isArray: true})
    steps: string[];

    @ApiProperty({description: 'Markdown'})
    actualResult: string;

    @ApiProperty({description: 'Markdown'})
    expectedResult: string;

    @ApiProperty({type: DefectStatusChangeDto, isArray: true, description: 'От ранних к поздним; первая — дефект заведён'})
    statusChanges: DefectStatusChangeDto[];

    @ApiProperty({type: AttachmentDto, isArray: true})
    attachments: AttachmentDto[];

    static fromDetails(details: DefectDetails): DefectDto {
        const {defect} = details;
        return Object.assign(DefectListItemDto.from(details), {
            preconditions: defect.preconditions,
            steps: defect.steps,
            actualResult: defect.actualResult,
            expectedResult: defect.expectedResult,
            statusChanges: details.statusChanges.map((change) => DefectStatusChangeDto.from(change)),
            attachments: details.attachments.map((attachment) => AttachmentDto.from(attachment)),
        });
    }
}
