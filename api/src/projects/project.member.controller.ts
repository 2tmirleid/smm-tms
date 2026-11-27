import {Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Put, Query} from "@nestjs/common";
import {ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiQuery, ApiTags} from "@nestjs/swagger";
import {CurrentUser} from "../auth/auth.decorators.js";
import type {AuthUser} from "../auth/auth.types.js";
import {UserSummaryDto} from "../users/dto/user.summary.dto.js";
import {AddMemberDto, TransferLeadDto, UpdateMemberDto} from "./dto/member.dto.js";
import {ProjectMemberDto} from "./dto/project.dto.js";
import {ProjectMemberService} from "./project.member.service.js";

@ApiTags('project members')
@ApiBearerAuth('JWT-auth')
@Controller('projects/:key')
export class ProjectMemberController {
    constructor(private readonly memberService: ProjectMemberService) {}

    @Get('members')
    @ApiOkResponse({type: ProjectMemberDto, isArray: true})
    async list(@CurrentUser() user: AuthUser, @Param('key') key: string): Promise<ProjectMemberDto[]> {
        return (await this.memberService.list(key, user)).map((member) => ProjectMemberDto.from(member));
    }

    @Get('candidates')
    @ApiQuery({name: 'search', required: false, description: 'Имя, фамилия, почта или ник'})
    @ApiOkResponse({type: UserSummaryDto, isArray: true, description: 'Активные пользователи вне проекта (до 20)'})
    async candidates(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Query('search') search?: string,
    ): Promise<UserSummaryDto[]> {
        return (await this.memberService.candidates(key, user, search)).map((candidate) => UserSummaryDto.from(candidate));
    }

    @Post('members')
    @ApiCreatedResponse({type: ProjectMemberDto})
    async add(@CurrentUser() user: AuthUser, @Param('key') key: string, @Body() dto: AddMemberDto): Promise<ProjectMemberDto> {
        return ProjectMemberDto.from(await this.memberService.add(key, user, dto));
    }

    @Patch('members/:userId')
    @ApiOkResponse({type: ProjectMemberDto})
    async updateRole(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('userId', ParseIntPipe) userId: number,
        @Body() dto: UpdateMemberDto,
    ): Promise<ProjectMemberDto> {
        return ProjectMemberDto.from(await this.memberService.updateRole(key, user, userId, dto.role));
    }

    @Delete('members/:userId')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse()
    remove(@CurrentUser() user: AuthUser, @Param('key') key: string, @Param('userId', ParseIntPipe) userId: number): Promise<void> {
        return this.memberService.remove(key, user, userId);
    }

    @Put('lead')
    @ApiOkResponse({type: ProjectMemberDto, isArray: true, description: 'Обновлённый список участников'})
    async transferLead(@CurrentUser() user: AuthUser, @Param('key') key: string, @Body() dto: TransferLeadDto): Promise<ProjectMemberDto[]> {
        return (await this.memberService.transferLead(key, user, dto)).map((member) => ProjectMemberDto.from(member));
    }
}
