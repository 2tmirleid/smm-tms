import {PlanningModule} from "./planning/planning.module.js";
import {TaskModule} from "./tasks/task.module.js";
import {NotesModule} from './notes/notes.module.js';
import {Module} from "@nestjs/common";
import {TypeOrmModule} from "@nestjs/typeorm";
import {ConfigModule} from "@nestjs/config";
import {UserModule} from "./users/user.module.js";
import {dataSourceOptions} from "./database/data-source.js";
import {AuthModule} from "./auth/auth.module.js";
import {ProjectModule} from "./projects/project.module.js";
import {DefectModule} from "./defects/defect.module.js";
import {AttachmentModule} from "./attachments/attachment.module.js";
import {WikiModule} from "./wiki/wiki.module.js";
import {NotificationModule} from "./notifications/notification.module.js";

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '.env',
        }),
        TypeOrmModule.forRoot({
            ...dataSourceOptions,
            migrationsRun: true,
            // DB_LOGGING=false выключает SQL-лог (e2e-тесты)
            logging: process.env.DB_LOGGING !== 'false'
        }),
        UserModule,
        AuthModule,
        ProjectModule,
        DefectModule,
        AttachmentModule,
        WikiModule,
        NotificationModule,
        NotesModule,
        TaskModule,
        PlanningModule,
    ],
    controllers: [],
    providers: []
})
export class AppModule {}