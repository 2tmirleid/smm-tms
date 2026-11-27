import {Body, Controller, Get, HttpCode, HttpStatus, Param, ParseEnumPipe, ParseIntPipe, Post, Put, Query} from "@nestjs/common";
import {ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiQuery, ApiTags} from "@nestjs/swagger";
import {CurrentUser} from "../auth/auth.decorators.js";
import type {AuthUser} from "../auth/auth.types.js";
import {UserSummaryDto} from "../users/dto/user.summary.dto.js";
import {NotificationPageDto, NotificationSummaryDto, SetWatchingDto, WatchStateDto} from "./dto/notification.dto.js";
import {NotificationFilter, NotificationService} from "./notification.service.js";
import {WatchService} from "./watch.service.js";
import {WatchKind, WatchSubjects} from "./watch.subjects.js";

@ApiTags('notifications')
@ApiBearerAuth('JWT-auth')
@Controller('notifications')
export class NotificationController {
    constructor(private readonly notificationService: NotificationService) {}

    @Get()
    @ApiQuery({name: 'filter', required: false, enum: NotificationFilter, description: 'По умолчанию — все'})
    @ApiQuery({name: 'before', required: false, type: Number, description: 'Следующая страница: id последнего полученного'})
    @ApiQuery({name: 'limit', required: false, type: Number, description: 'До 100, по умолчанию 30'})
    @ApiOkResponse({type: NotificationPageDto, description: 'Свои уведомления по видимым проектам, новые первыми'})
    async list(
        @CurrentUser() user: AuthUser,
        @Query('filter', new ParseEnumPipe(NotificationFilter, {optional: true})) filter?: NotificationFilter,
        @Query('before', new ParseIntPipe({optional: true})) before?: number,
        @Query('limit', new ParseIntPipe({optional: true})) limit?: number,
    ): Promise<NotificationPageDto> {
        return NotificationPageDto.from(await this.notificationService.list(user, filter ?? NotificationFilter.All, before, limit));
    }

    @Get('summary')
    @ApiOkResponse({type: NotificationSummaryDto, description: 'Счётчики для колокольчика — клиент опрашивает его'})
    summary(@CurrentUser() user: AuthUser): Promise<NotificationSummaryDto> {
        return this.notificationService.summary(user);
    }

    @Post('seen')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse({description: 'Список открыли: красная точка гаснет, уведомления остаются непрочитанными'})
    seen(@CurrentUser() user: AuthUser): Promise<void> {
        return this.notificationService.markSeen(user);
    }

    @Post('read')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse({description: '«Прочитать все»'})
    readAll(@CurrentUser() user: AuthUser): Promise<void> {
        return this.notificationService.markAllRead(user);
    }

    @Post(':id/read')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse()
    read(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.notificationService.markRead(user, id);
    }

    @Post(':id/unwatch')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse({description: 'Отписаться от объекта уведомления: сценария, дефекта или страницы вики'})
    unwatch(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.notificationService.unwatch(user, id);
    }
}

@ApiTags('notifications')
@ApiBearerAuth('JWT-auth')
@Controller('projects/:key/watches/:kind/:ref')
export class WatchController {
    constructor(
        private readonly subjects: WatchSubjects,
        private readonly watches: WatchService,
    ) {}

    @Get()
    @ApiOkResponse({type: WatchStateDto, description: 'kind: scenarios (ref — номер), defects (номер), wiki-pages (id)'})
    async state(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('kind', new ParseEnumPipe(WatchKind)) kind: WatchKind,
        @Param('ref', ParseIntPipe) ref: number,
    ): Promise<WatchStateDto> {
        return this.watches.state(await this.subjects.resolve(key, user, kind, ref), user.id);
    }

    @Get('watchers')
    @ApiOkResponse({type: [UserSummaryDto], description: 'Кто отслеживает'})
    async watchers(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('kind', new ParseEnumPipe(WatchKind)) kind: WatchKind,
        @Param('ref', ParseIntPipe) ref: number,
    ): Promise<UserSummaryDto[]> {
        const users = await this.watches.watchers(await this.subjects.resolve(key, user, kind, ref));
        return users.map((watcher) => UserSummaryDto.from(watcher));
    }

    @Put()
    @ApiOkResponse({type: WatchStateDto, description: '«Отслеживать» / «Не отслеживать»'})
    async set(
        @CurrentUser() user: AuthUser,
        @Param('key') key: string,
        @Param('kind', new ParseEnumPipe(WatchKind)) kind: WatchKind,
        @Param('ref', ParseIntPipe) ref: number,
        @Body() dto: SetWatchingDto,
    ): Promise<WatchStateDto> {
        const subject = await this.subjects.resolve(key, user, kind, ref);
        await this.watches.set(subject, user.id, dto.watching);
        return this.watches.state(subject, user.id);
    }
}
