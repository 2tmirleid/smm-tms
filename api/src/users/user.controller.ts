import {Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Put, UploadedFile} from "@nestjs/common";
import {ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiTags} from "@nestjs/swagger";
import {CurrentUser, Roles} from "../auth/auth.decorators.js";
import type {AuthUser} from "../auth/auth.types.js";
import {UserRole} from "../entities/user.entity.js";
import type {ImageFile} from "./avatar.storage.js";
import {avatarFilePipe, AvatarUpload} from "./avatar.upload.js";
import {CreateUserDto} from "./dto/create.user.dto.js";
import {UpdateUserDto} from "./dto/update.user.dto.js";
import {UserDto} from "./dto/user.dto.js";
import {UserService} from "./user.service.js";

@ApiTags('users')
@ApiBearerAuth('JWT-auth')
@Controller('users')
export class UserController {
    constructor(private readonly userService: UserService) {}

    @Roles([UserRole.Admin])
    @Get()
    @ApiOkResponse({type: UserDto, isArray: true})
    async findAll(): Promise<UserDto[]> {
        return (await this.userService.findAll()).map((user) => UserDto.from(user));
    }

    @Roles([UserRole.Admin])
    @Post()
    @ApiCreatedResponse({type: UserDto})
    async create(@Body() dto: CreateUserDto): Promise<UserDto> {
        return UserDto.from(await this.userService.create(dto));
    }

    @Roles([UserRole.Admin])
    @Patch(':id')
    @ApiOkResponse({type: UserDto})
    async update(@CurrentUser() actor: AuthUser, @Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto): Promise<UserDto> {
        return UserDto.from(await this.userService.update(id, dto, actor.id));
    }

    @Roles([UserRole.Admin])
    @Post(':id/block')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({type: UserDto})
    async block(@CurrentUser() actor: AuthUser, @Param('id', ParseIntPipe) id: number): Promise<UserDto> {
        return UserDto.from(await this.userService.block(id, actor.id));
    }

    @Roles([UserRole.Admin])
    @Post(':id/unblock')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({type: UserDto})
    async unblock(@Param('id', ParseIntPipe) id: number): Promise<UserDto> {
        return UserDto.from(await this.userService.unblock(id));
    }

    @Put('me/avatar')
    @AvatarUpload()
    @ApiOkResponse({type: UserDto})
    async setAvatar(@CurrentUser() user: AuthUser, @UploadedFile(avatarFilePipe) file: ImageFile): Promise<UserDto> {
        return UserDto.from(await this.userService.setAvatar(user.id, file));
    }
}
