import {TaskLinkEntity} from "../entities/task.link.entity.js";
import {TaskEntity} from "../entities/task.entity.js";
import {TaskCommentEntity} from "../entities/task.comment.entity.js";
import {NoteFolderEntity} from '../entities/note.folder.entity.js';
import {NoteEntity} from '../entities/note.entity.js';
import "dotenv/config";
import {DataSource, DataSourceOptions} from "typeorm";
import {AgentCredentialEntity} from "../entities/agent.credential.entity.js";
import {AttachmentEntity} from "../entities/attachment.entity.js";
import {CiTokenEntity} from "../entities/ci.token.entity.js";
import {GitlabConnectionEntity} from "../entities/gitlab.connection.entity.js";
import {NotificationEntity} from "../entities/notification.entity.js";
import {DefectCommentEntity} from "../entities/defect.comment.entity.js";
import {DefectEntity} from "../entities/defect.entity.js";
import {DefectLinkEntity} from "../entities/defect.link.entity.js";
import {DefectStatusChangeEntity} from "../entities/defect.status.change.entity.js";
import {ProjectEntity} from "../entities/project.entity.js";
import {ProjectMemberEntity} from "../entities/project.member.entity.js";
import {RefreshSessionEntity} from "../entities/refresh.session.entity.js";
import {ScenarioCommentEntity} from "../entities/scenario.comment.entity.js";
import {ScenarioEntity} from "../entities/scenario.entity.js";
import {ScenarioFilterEntity} from "../entities/scenario.filter.entity.js";
import {ScenarioFolderEntity} from "../entities/scenario.folder.entity.js";
import {ScenarioLinkEntity} from "../entities/scenario.link.entity.js";
import {ScenarioVersionEntity} from "../entities/scenario.version.entity.js";
import {SharedStepEntity} from "../entities/shared.step.entity.js";
import {TestPlanEntity} from "../entities/test.plan.entity.js";
import {TestPlanItemEntity} from "../entities/test.plan.item.entity.js";
import {TestRunEntity} from "../entities/test.run.entity.js";
import {TestRunItemEntity} from "../entities/test.run.item.entity.js";
import {UserEntity} from "../entities/user.entity.js";
import {WatchEntity} from "../entities/watch.entity.js";
import {WikiCommentEntity} from "../entities/wiki.comment.entity.js";
import {WikiPageEntity} from "../entities/wiki.page.entity.js";
import {WikiPageVersionEntity} from "../entities/wiki.page.version.entity.js";
import {WikiSectionEntity} from "../entities/wiki.section.entity.js";
import {WikiTemplateEntity} from "../entities/wiki.template.entity.js";

export const dataSourceOptions: DataSourceOptions = {
    type: 'postgres',
    host: process.env.POSTGRES_HOST,
    port: Number(process.env.POSTGRES_PORT),
    database: process.env.POSTGRES_DB,
    username: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    // Явный список, а не glob: работает и в dist, и при запуске из исходников (e2e-тесты). Новую сущность добавлять сюда
    entities: [
        NoteFolderEntity,
        NoteEntity,
        TaskEntity,
        TaskCommentEntity,
        TaskLinkEntity,
        UserEntity,
        NotificationEntity,
        WatchEntity,
        AgentCredentialEntity,
        RefreshSessionEntity,
        ProjectEntity,
        ProjectMemberEntity,
        ScenarioFolderEntity,
        ScenarioEntity,
        SharedStepEntity,
        ScenarioVersionEntity,
        ScenarioCommentEntity,
        AttachmentEntity,
        ScenarioFilterEntity,
        ScenarioLinkEntity,
        TestPlanEntity,
        TestPlanItemEntity,
        TestRunEntity,
        TestRunItemEntity,
        DefectEntity,
        DefectLinkEntity,
        DefectStatusChangeEntity,
        DefectCommentEntity,
        CiTokenEntity,
        GitlabConnectionEntity,
        WikiSectionEntity,
        WikiPageEntity,
        WikiPageVersionEntity,
        WikiCommentEntity,
        WikiTemplateEntity,
    ],
    migrations: [`${import.meta.dirname}/../migrations/*.js`],
};

// Используется CLI TypeORM: npm run migration:generate / migration:run / migration:revert
export default new DataSource(dataSourceOptions);
