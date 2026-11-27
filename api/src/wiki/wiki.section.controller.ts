import {Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post} from "@nestjs/common";
import {ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags} from "@nestjs/swagger";
import {CurrentUser} from "../auth/auth.decorators.js";
import type {AuthUser} from "../auth/auth.types.js";
import {CreateWikiSectionDto, WikiMoveDto, WikiSectionDto, WikiSectionNameDto} from "./dto/wiki.section.dto.js";
import {WikiSectionService} from "./wiki.section.service.js";

@ApiTags('wiki')
@ApiBearerAuth('JWT-auth')
@Controller('projects/:key/wiki/sections')
export class WikiSectionController {
    constructor(private readonly sectionService: WikiSectionService) {}

    @Get()
    @ApiOkResponse({type: WikiSectionDto, isArray: true})
    async list(@CurrentUser() user: AuthUser, @Param('key') key: string): Promise<WikiSectionDto[]> {
        return (await this.sectionService.list(key, user)).map((section) => WikiSectionDto.from(section));
    }

    @Post()
    @ApiCreatedResponse({type: WikiSectionDto})
    async create(@CurrentUser() user: AuthUser, @Param('key') key: string, @Body() dto: CreateWikiSectionDto): Promise<WikiSectionDto> {
        return WikiSectionDto.from(await this.sectionService.create(key, user, dto));
    }

    @Patch(':id')
    @ApiOkResponse({type: WikiSectionDto})
    async rename(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: WikiSectionNameDto,
    ): Promise<WikiSectionDto> {
        return WikiSectionDto.from(await this.sectionService.rename(key, user, id, dto));
    }

    @Post(':id/move')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse({description: 'sectionId — новый родительский раздел'})
    move(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('id', ParseIntPipe) id: number, @Body() dto: WikiMoveDto): Promise<void> {
        return this.sectionService.move(key, user, id, dto);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse({description: 'Вложенные разделы и страницы переходят в родительский раздел'})
    remove(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.sectionService.remove(key, user, id);
    }
}
