import {MigrationInterface, QueryRunner} from "typeorm";

export class EnsureNoteFolders1795350000000 implements MigrationInterface {
    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS note_folders (
            id SERIAL PRIMARY KEY,
            project_id integer NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
            user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            name varchar(255) NOT NULL,
            UNIQUE(project_id, user_id, name)
        )`);
    }

    async down(): Promise<void> {
        // AddNotes owns this table, including installations that predate this repair.
    }
}
