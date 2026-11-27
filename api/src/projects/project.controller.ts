import {Body, Controller, Get, HttpCode, HttpStatus, Param, ParseBoolPipe, Patch, Post, Put, Query, UploadedFile} from "@nestjs/common";
import {ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiQuery, ApiTags} from "@nestjs/swagger";
import {CurrentUser, Roles} from "../auth/auth.decorators.js";
import type {AuthUser} from "../auth/auth.types.js";
import {UserRole} from "../entities/user.entity.js";
import type {ImageFile} from "../users/avatar.storage.js";
import {avatarFilePipe, AvatarUpload} from "../users/avatar.upload.js";
import {CreateProjectDto} from "./dto/create.project.dto.js";
import {ProjectDto} from "./dto/project.dto.js";
import {UpdateProjectDto} from "./dto/update.project.dto.js";
import {ProjectService} from "./project.service.js";

@ApiTags('projects')
@ApiBearerAuth('JWT-auth')
@Controller('projects')
export class ProjectController {
    constructor(private readonly projectService: ProjectService) {}

    @Get()
    @ApiQuery({name: 'includeArchived', required: false, type: Boolean, description: 'Показать архивные (только для админа)'})
    @ApiOkResponse({type: ProjectDto, isArray: true})
    async findVisible(
        @CurrentUser() user: AuthUser,
        @Query('includeArchived', new ParseBoolPipe({optional: true})) includeArchived = false,
    ): Promise<ProjectDto[]> {
        const items = await this.projectService.list(user, includeArchived);
        return items.map((project) => ProjectDto.from(project, user.id));
    }

    @Roles([UserRole.Admin])
    @Post()
    @ApiCreatedResponse({type: ProjectDto})
    async create(@CurrentUser() user: AuthUser, @Body() dto: CreateProjectDto): Promise<ProjectDto> {
        return ProjectDto.from(await this.projectService.create(dto), user.id);
    }

    @Get(':key')
    @ApiOkResponse({type: ProjectDto})
    async findOne(@CurrentUser() user: AuthUser, @Param('key') key: string): Promise<ProjectDto> {
        return ProjectDto.from(await this.projectService.findOne(key, user), user.id);
    }

    @Patch(':key')
    @ApiOkResponse({type: ProjectDto})
    async update(@CurrentUser() user: AuthUser, @Param('key') key: string, @Body() dto: UpdateProjectDto): Promise<ProjectDto> {
        return ProjectDto.from(await this.projectService.update(key, user, dto), user.id);
    }

    @Put(':key/avatar')
    @AvatarUpload()
    @ApiOkResponse({type: ProjectDto, description: 'Лид проекта или админ'})
    async setAvatar(@CurrentUser() user: AuthUser, @Param('key') key: string, @UploadedFile(avatarFilePipe) file: ImageFile): Promise<ProjectDto> {
        return ProjectDto.from(await this.projectService.setAvatar(key, user, file), user.id);
    }

    @Roles([UserRole.Admin])
    @Post(':key/archive')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({type: ProjectDto})
    async archive(@CurrentUser() user: AuthUser, @Param('key') key: string): Promise<ProjectDto> {
        return ProjectDto.from(await this.projectService.setArchived(key, user, true), user.id);
    }

    @Roles([UserRole.Admin])
    @Post(':key/unarchive')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({type: ProjectDto})
    async unarchive(@CurrentUser() user: AuthUser, @Param('key') key: string): Promise<ProjectDto> {
        return ProjectDto.from(await this.projectService.setArchived(key, user, false), user.id);
    }
}
