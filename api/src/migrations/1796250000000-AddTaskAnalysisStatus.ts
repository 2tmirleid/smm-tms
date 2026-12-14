import {MigrationInterface, QueryRunner} from "typeorm";

export class AddTaskAnalysisStatus1796250000000 implements MigrationInterface {
    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('ALTER TABLE tasks DROP CONSTRAINT tasks_status_check');
        await queryRunner.query("ALTER TABLE tasks ADD CONSTRAINT tasks_status_check CHECK (status IN ('open', 'analysis', 'in_progress', 'review', 'done'))");
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query("UPDATE tasks SET status = 'open' WHERE status = 'analysis'");
        await queryRunner.query('ALTER TABLE tasks DROP CONSTRAINT tasks_status_check');
        await queryRunner.query("ALTER TABLE tasks ADD CONSTRAINT tasks_status_check CHECK (status IN ('open', 'in_progress', 'review', 'done'))");
    }
}
