import {MigrationInterface, QueryRunner} from "typeorm";

export class AddProjectPlanning1797250000000 implements MigrationInterface {
    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE project_planning (
            project_id integer NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
            kind varchar(12) NOT NULL CHECK (kind IN ('roadmap', 'diagrams', 'boards')),
            revision integer NOT NULL DEFAULT 0,
            content jsonb NOT NULL,
            PRIMARY KEY (project_id, kind)
        )`);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('DROP TABLE project_planning');
    }
}
