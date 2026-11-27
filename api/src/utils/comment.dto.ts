import {ApiProperty} from "@nestjs/swagger";
import {IsNotEmpty, IsString, MaxLength} from "class-validator";
import type {DefectCommentEntity} from "../entities/defect.comment.entity.js";
import type {ScenarioCommentEntity} from "../entities/scenario.comment.entity.js";
import type {WikiCommentEntity} from "../entities/wiki.comment.entity.js";
import {summaryOf, UserSummaryDto} from "../users/dto/user.summary.dto.js";
import {Trim} from "../utils/validation.js";

export class CommentDto {
    @ApiProperty()
    id: number;

    @ApiProperty({type: UserSummaryDto, nullable: true})
    author: UserSummaryDto | null;

    @ApiProperty({description: 'Markdown'})
    body: string;

    @ApiProperty()
    createdAt: Date;

    @ApiProperty({description: 'Комментарий правили после публикации'})
    edited: boolean;

    /** comment — с author; у сценариев, дефектов и страниц вики комментарии устроены одинаково */
    static from(comment: ScenarioCommentEntity | DefectCommentEntity | WikiCommentEntity): CommentDto {
        return {
            id: comment.id,
            author: summaryOf(comment.author),
            body: comment.body,
            createdAt: comment.createdAt,
            edited: comment.updatedAt.getTime() > comment.createdAt.getTime(),
        };
    }
}

export class SaveCommentDto {
    @ApiProperty({description: 'Markdown'})
    @Trim()
    @IsString()
    @IsNotEmpty({message: 'Напишите комментарий'})
    @MaxLength(10_000, {message: 'Комментарий: не длиннее 10 000 символов'})
    body: string;
}
