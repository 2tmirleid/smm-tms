import { MigrationInterface, QueryRunner } from "typeorm";

export class AddGitlabLaunch1793220583060 implements MigrationInterface {
    name = 'AddGitlabLaunch1793220583060'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "gitlab_connections" ("project_id" integer NOT NULL, "url" character varying(500) NOT NULL, "gitlab_project" character varying(255) NOT NULL, "ref" character varying(255) NOT NULL, "trigger_token" text NOT NULL, "updated_by_id" integer, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_9ff0e03c4e6c49e857d1e351a32" PRIMARY KEY ("project_id"))`);
        await queryRunner.query(`ALTER TABLE "test_runs" ADD "launch" jsonb`);
        await queryRunner.query(`ALTER TABLE "gitlab_connections" ADD CONSTRAINT "FK_9ff0e03c4e6c49e857d1e351a32" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "gitlab_connections" ADD CONSTRAINT "FK_bc91b3a185bd10ea280724407b7" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "gitlab_connections" DROP CONSTRAINT "FK_bc91b3a185bd10ea280724407b7"`);
        await queryRunner.query(`ALTER TABLE "gitlab_connections" DROP CONSTRAINT "FK_9ff0e03c4e6c49e857d1e351a32"`);
        await queryRunner.query(`ALTER TABLE "test_runs" DROP COLUMN "launch"`);
        await queryRunner.query(`DROP TABLE "gitlab_connections"`);
    }

}
