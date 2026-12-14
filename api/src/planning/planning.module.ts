import {validRoadmap, validWorkspace} from "./planning.validation.js";
import {Body, ConflictException, Controller, Get, Module, Param, ParseEnumPipe, Put, BadRequestException} from "@nestjs/common";
import {IsInt, IsObject, Min} from "class-validator";
import {DataSource} from "typeorm";
import {CurrentUser} from "../auth/auth.decorators.js";
import type {AuthUser} from "../auth/auth.types.js";
import {PROJECT_ROLES} from "../entities/project.member.entity.js";
import {ProjectAccess} from "../projects/project.access.js";
import {ProjectModule} from "../projects/project.module.js";

enum PlanningKind { Roadmap = 'roadmap', Diagrams = 'diagrams', Boards = 'boards' }

class SavePlanningDto {
    @IsInt()
    @Min(0)
    revision: number;

    @IsObject()
    content: Record<string, unknown>;
}

interface PlanningDocument {
    revision: number;
    content: Record<string, unknown>;
}

@Controller('projects/:key/planning')
class PlanningController {
    constructor(private readonly db: DataSource, private readonly access: ProjectAccess) {}

    @Get(':kind')
    async get(@Param('key') key: string, @Param('kind', new ParseEnumPipe(PlanningKind)) kind: PlanningKind,
              @CurrentUser() user: AuthUser): Promise<PlanningDocument> {
        const {id} = await this.access.getViewable(key, user);
        const [document] = await this.db.query<PlanningDocument[]>(
            'SELECT revision, content FROM project_planning WHERE project_id = $1 AND kind = $2', [id, kind]);
        return document ?? {revision: 0, content: {}};
    }

    @Put(':kind')
    async save(@Param('key') key: string, @Param('kind', new ParseEnumPipe(PlanningKind)) kind: PlanningKind,
               @CurrentUser() user: AuthUser, @Body() dto: SavePlanningDto): Promise<PlanningDocument> {
        const {id} = await this.access.getWritable(key, user, PROJECT_ROLES, 'Нет доступа к редактированию проекта');
        const content = JSON.stringify(dto.content);
        if (Buffer.byteLength(content) > 800_000) throw new BadRequestException('Размер раздела превышает 800 КБ');
        const valid = kind === PlanningKind.Roadmap ? validRoadmap(dto.content) : validWorkspace(dto.content, kind === PlanningKind.Boards);
        if (!valid) throw new BadRequestException('Некорректное содержимое раздела');
        const sql = dto.revision === 0
            ? `INSERT INTO project_planning (project_id, kind, revision, content) VALUES ($1, $2, 1, $3)
               ON CONFLICT DO NOTHING RETURNING revision, content`
            : `WITH saved AS (UPDATE project_planning SET revision = revision + 1, content = $3
               WHERE project_id = $1 AND kind = $2 AND revision = $4 RETURNING revision, content)
               SELECT revision, content FROM saved`;
        const params = dto.revision === 0 ? [id, kind, content] : [id, kind, content, dto.revision];
        const [saved] = await this.db.query<PlanningDocument[]>(sql, params);
        if (!saved) throw new ConflictException('Раздел уже изменил коллега. Обновите страницу перед повторным сохранением.');
        return saved;
    }
}

@Module({imports: [ProjectModule], controllers: [PlanningController]})
export class PlanningModule {}
