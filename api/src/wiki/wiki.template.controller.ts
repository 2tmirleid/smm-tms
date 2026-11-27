import {Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post} from "@nestjs/common";
import {ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags} from "@nestjs/swagger";
import {CurrentUser} from "../auth/auth.decorators.js";
import type {AuthUser} from "../auth/auth.types.js";
import {CreateWikiTemplateDto, UpdateWikiTemplateDto, WikiTemplateDetailsDto, WikiTemplateDto} from "./dto/wiki.template.dto.js";
import {WikiTemplateService} from "./wiki.template.service.js";

@ApiTags('wiki')
@ApiBearerAuth('JWT-auth')
@Controller('projects/:key/wiki')
export class WikiTemplateController {
    constructor(private readonly templateService: WikiTemplateService) {}

    @Get('templates')
    @ApiOkResponse({type: WikiTemplateDto, isArray: true, description: 'Чаще используемые — первыми'})
    async list(@CurrentUser() user: AuthUser, @Param('key') key: string): Promise<WikiTemplateDto[]> {
        return (await this.templateService.list(key, user)).map((template) => WikiTemplateDto.from(template));
    }

    @Get('templates/:id')
    @ApiOkResponse({type: WikiTemplateDetailsDto})
    async findOne(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('id', ParseIntPipe) id: number): Promise<WikiTemplateDetailsDto> {
        return WikiTemplateDetailsDto.fromDetails(await this.templateService.details(key, user, id));
    }

    @Post('pages/:id/template')
    @ApiCreatedResponse({type: WikiTemplateDetailsDto, description: 'Шаблон из страницы: лид или админ'})
    async createFromPage(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('id', ParseIntPipe) pageId: number,
        @Body() dto: CreateWikiTemplateDto,
    ): Promise<WikiTemplateDetailsDto> {
        return WikiTemplateDetailsDto.fromDetails(await this.templateService.createFromPage(key, user, pageId, dto));
    }

    @Patch('templates/:id')
    @ApiOkResponse({type: WikiTemplateDetailsDto, description: 'Лид или админ'})
    async update(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateWikiTemplateDto,
    ): Promise<WikiTemplateDetailsDto> {
        return WikiTemplateDetailsDto.fromDetails(await this.templateService.update(key, user, id, dto));
    }

    @Delete('templates/:id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse({description: 'Лид или админ; страницы, созданные по шаблону, остаются'})
    remove(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.templateService.remove(key, user, id);
    }
}
