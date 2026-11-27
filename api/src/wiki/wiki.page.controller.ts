import {Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query} from "@nestjs/common";
import {ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiQuery, ApiTags} from "@nestjs/swagger";
import {CurrentUser} from "../auth/auth.decorators.js";
import type {AuthUser} from "../auth/auth.types.js";
import {CommentDto, SaveCommentDto} from "../utils/comment.dto.js";
import {WikiMoveDto} from "./dto/wiki.section.dto.js";
import {CreateWikiPageDto, OutdatedDto, UpdateWikiPageDto, WikiPageDto, WikiPageSummaryDto} from "./dto/wiki.page.dto.js";
import {WikiCommentService} from "./wiki.comment.service.js";
import {WikiPageService} from "./wiki.page.service.js";

@ApiTags('wiki')
@ApiBearerAuth('JWT-auth')
@Controller('projects/:key/wiki/pages')
export class WikiPageController {
    constructor(
        private readonly pageService: WikiPageService,
        private readonly commentService: WikiCommentService,
    ) {}

    @Get()
    @ApiQuery({name: 'search', required: false, description: 'Поиск по названию и тексту'})
    @ApiOkResponse({type: WikiPageSummaryDto, isArray: true})
    async list(@CurrentUser() user: AuthUser, @Param('key') key: string, @Query('search') search?: string): Promise<WikiPageSummaryDto[]> {
        return (await this.pageService.list(key, user, search)).map((page) => WikiPageSummaryDto.from(page));
    }

    @Post()
    @ApiCreatedResponse({type: WikiPageDto, description: 'Новая страница — черновик'})
    async create(@CurrentUser() user: AuthUser, @Param('key') key: string, @Body() dto: CreateWikiPageDto): Promise<WikiPageDto> {
        return WikiPageDto.fromDetails(await this.pageService.create(key, user, dto));
    }

    @Get(':id')
    @ApiOkResponse({type: WikiPageDto})
    async findOne(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('id', ParseIntPipe) id: number): Promise<WikiPageDto> {
        return WikiPageDto.fromDetails(await this.pageService.details(key, user, id));
    }

    @Patch(':id')
    @ApiOkResponse({type: WikiPageDto, description: 'Автор, владелец, лид или админ'})
    async update(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateWikiPageDto,
    ): Promise<WikiPageDto> {
        return WikiPageDto.fromDetails(await this.pageService.update(key, user, id, dto));
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse({description: 'Автор, владелец, лид или админ'})
    remove(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.pageService.remove(key, user, id);
    }

    @Post(':id/move')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse()
    move(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('id', ParseIntPipe) id: number, @Body() dto: WikiMoveDto): Promise<void> {
        return this.pageService.move(key, user, id, dto);
    }

    @Post(':id/pin')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({type: WikiPageDto, description: 'Лид или админ'})
    async pin(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('id', ParseIntPipe) id: number): Promise<WikiPageDto> {
        return WikiPageDto.fromDetails(await this.pageService.setPinned(key, user, id, true));
    }

    @Delete(':id/pin')
    @ApiOkResponse({type: WikiPageDto, description: 'Лид или админ'})
    async unpin(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('id', ParseIntPipe) id: number): Promise<WikiPageDto> {
        return WikiPageDto.fromDetails(await this.pageService.setPinned(key, user, id, false));
    }

    @Post(':id/outdated')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({type: WikiPageDto, description: 'Любой участник'})
    async markOutdated(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: OutdatedDto,
    ): Promise<WikiPageDto> {
        return WikiPageDto.fromDetails(await this.pageService.markOutdated(key, user, id, dto.reason));
    }

    @Post(':id/review')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({type: WikiPageDto, description: 'Подтвердить актуальность: автор, владелец, лид или админ'})
    async confirmActual(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('id', ParseIntPipe) id: number): Promise<WikiPageDto> {
        return WikiPageDto.fromDetails(await this.pageService.confirmActual(key, user, id));
    }

    @Get(':id/comments')
    @ApiOkResponse({type: CommentDto, isArray: true, description: 'От старых к новым'})
    async comments(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('id', ParseIntPipe) id: number): Promise<CommentDto[]> {
        return (await this.commentService.list(key, user, id)).map((comment) => CommentDto.from(comment));
    }

    @Post(':id/comments')
    @ApiCreatedResponse({type: CommentDto})
    async addComment(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: SaveCommentDto,
    ): Promise<CommentDto> {
        return CommentDto.from(await this.commentService.create(key, user, id, dto.body));
    }

    @Patch(':id/comments/:commentId')
    @ApiOkResponse({type: CommentDto})
    async editComment(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('id', ParseIntPipe) id: number,
        @Param('commentId', ParseIntPipe) commentId: number,
        @Body() dto: SaveCommentDto,
    ): Promise<CommentDto> {
        return CommentDto.from(await this.commentService.update(key, user, id, commentId, dto.body));
    }

    @Delete(':id/comments/:commentId')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse()
    removeComment(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('id', ParseIntPipe) id: number,
        @Param('commentId', ParseIntPipe) commentId: number,
    ): Promise<void> {
        return this.commentService.remove(key, user, id, commentId);
    }
}
