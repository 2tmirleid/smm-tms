import { MigrationInterface, QueryRunner } from "typeorm";

export class AddDefects1792929974519 implements MigrationInterface {
    name = 'AddDefects1792929974519'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "attachments" DROP CONSTRAINT "CHK_f65201d2c839b3426a7a7dd67a"`);
        await queryRunner.query(`CREATE TYPE "public"."defects_severity_enum" AS ENUM('blocker', 'critical', 'high', 'medium', 'low')`);
        await queryRunner.query(`CREATE TYPE "public"."defect_status_enum" AS ENUM('new', 'in_progress', 'fixed', 'reopened', 'closed', 'rejected')`);
        await queryRunner.query(`CREATE TABLE "defects" ("id" SERIAL NOT NULL, "project_id" integer NOT NULL, "number" integer NOT NULL, "title" character varying(500) NOT NULL, "preconditions" text, "steps" jsonb NOT NULL DEFAULT '[]', "actual_result" text NOT NULL, "expected_result" text NOT NULL, "severity" "public"."defects_severity_enum" NOT NULL, "status" "public"."defect_status_enum" NOT NULL DEFAULT 'new', "build" character varying(100) NOT NULL, "stand" character varying(100), "jira_link" character varying(2000), "created_by_id" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_b4bca3e4d032e3b50d1889ad296" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_304d3027e41972f6307cac40a0" ON "defects"  ("project_id", "number") `);
        await queryRunner.query(`CREATE TABLE "defect_comments" ("id" SERIAL NOT NULL, "defect_id" integer NOT NULL, "author_id" integer, "body" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_ca004bbea56b65aee32caec273c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_6074ff3481ba1d6c9ad9ac9972" ON "defect_comments"  ("defect_id") `);
        await queryRunner.query(`CREATE TABLE "defect_links" ("id" SERIAL NOT NULL, "defect_id" integer NOT NULL, "run_item_id" integer, "scenario_id" integer, "step_index" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_1719dee9d184aeb09f371523de" CHECK ("run_item_id" IS NOT NULL OR "scenario_id" IS NOT NULL), CONSTRAINT "PK_89195798aab195529a31860561d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_6d2047ec738c747536f4876960" ON "defect_links"  ("defect_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_316a52485e426dd8a8dc595f9a" ON "defect_links"  ("run_item_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_37cfe483d371a7ca58a8bd640e" ON "defect_links"  ("scenario_id") `);
        await queryRunner.query(`CREATE TABLE "defect_status_changes" ("id" SERIAL NOT NULL, "defect_id" integer NOT NULL, "from_status" "public"."defect_status_enum", "to_status" "public"."defect_status_enum" NOT NULL, "author_id" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_9294e8f4d2a1d155bb016f590d8" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_1bc427fe68ada62a8510c0d85d" ON "defect_status_changes"  ("defect_id") `);
        await queryRunner.query(`ALTER TABLE "projects" ADD "defect_seq" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "attachments" ADD "defect_id" integer`);
        await queryRunner.query(`CREATE INDEX "IDX_0f5273fd8c517eec7e1e8470ac" ON "attachments"  ("defect_id") `);
        await queryRunner.query(`ALTER TABLE "attachments" ADD CONSTRAINT "CHK_e958ef8cd8ecceb7e2b39f9f9e" CHECK ("scenario_id" IS NOT NULL OR "run_item_id" IS NOT NULL OR "defect_id" IS NOT NULL)`);
        await queryRunner.query(`ALTER TABLE "defects" ADD CONSTRAINT "FK_6ede7432f95c001c2f938d8c2a4" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "defects" ADD CONSTRAINT "FK_74f7f6a4189fafef33ca50865ea" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "attachments" ADD CONSTRAINT "FK_0f5273fd8c517eec7e1e8470acc" FOREIGN KEY ("defect_id") REFERENCES "defects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "defect_comments" ADD CONSTRAINT "FK_6074ff3481ba1d6c9ad9ac99725" FOREIGN KEY ("defect_id") REFERENCES "defects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "defect_comments" ADD CONSTRAINT "FK_b963f32a263ac48aa94ed66769c" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "defect_links" ADD CONSTRAINT "FK_6d2047ec738c747536f48769608" FOREIGN KEY ("defect_id") REFERENCES "defects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "defect_links" ADD CONSTRAINT "FK_316a52485e426dd8a8dc595f9a8" FOREIGN KEY ("run_item_id") REFERENCES "test_run_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "defect_links" ADD CONSTRAINT "FK_37cfe483d371a7ca58a8bd640e1" FOREIGN KEY ("scenario_id") REFERENCES "scenarios"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "defect_status_changes" ADD CONSTRAINT "FK_1bc427fe68ada62a8510c0d85d0" FOREIGN KEY ("defect_id") REFERENCES "defects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "defect_status_changes" ADD CONSTRAINT "FK_ac574f15b0b4cfece191805759e" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "defect_status_changes" DROP CONSTRAINT "FK_ac574f15b0b4cfece191805759e"`);
        await queryRunner.query(`ALTER TABLE "defect_status_changes" DROP CONSTRAINT "FK_1bc427fe68ada62a8510c0d85d0"`);
        await queryRunner.query(`ALTER TABLE "defect_links" DROP CONSTRAINT "FK_37cfe483d371a7ca58a8bd640e1"`);
        await queryRunner.query(`ALTER TABLE "defect_links" DROP CONSTRAINT "FK_316a52485e426dd8a8dc595f9a8"`);
        await queryRunner.query(`ALTER TABLE "defect_links" DROP CONSTRAINT "FK_6d2047ec738c747536f48769608"`);
        await queryRunner.query(`ALTER TABLE "defect_comments" DROP CONSTRAINT "FK_b963f32a263ac48aa94ed66769c"`);
        await queryRunner.query(`ALTER TABLE "defect_comments" DROP CONSTRAINT "FK_6074ff3481ba1d6c9ad9ac99725"`);
        await queryRunner.query(`ALTER TABLE "attachments" DROP CONSTRAINT "FK_0f5273fd8c517eec7e1e8470acc"`);
        await queryRunner.query(`ALTER TABLE "defects" DROP CONSTRAINT "FK_74f7f6a4189fafef33ca50865ea"`);
        await queryRunner.query(`ALTER TABLE "defects" DROP CONSTRAINT "FK_6ede7432f95c001c2f938d8c2a4"`);
        await queryRunner.query(`ALTER TABLE "attachments" DROP CONSTRAINT "CHK_e958ef8cd8ecceb7e2b39f9f9e"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_0f5273fd8c517eec7e1e8470ac"`);
        await queryRunner.query(`ALTER TABLE "attachments" DROP COLUMN "defect_id"`);
        await queryRunner.query(`ALTER TABLE "projects" DROP COLUMN "defect_seq"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1bc427fe68ada62a8510c0d85d"`);
        await queryRunner.query(`DROP TABLE "defect_status_changes"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_37cfe483d371a7ca58a8bd640e"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_316a52485e426dd8a8dc595f9a"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6d2047ec738c747536f4876960"`);
        await queryRunner.query(`DROP TABLE "defect_links"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6074ff3481ba1d6c9ad9ac9972"`);
        await queryRunner.query(`DROP TABLE "defect_comments"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_304d3027e41972f6307cac40a0"`);
        await queryRunner.query(`DROP TABLE "defects"`);
        await queryRunner.query(`DROP TYPE "public"."defect_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."defects_severity_enum"`);
        await queryRunner.query(`ALTER TABLE "attachments" ADD CONSTRAINT "CHK_f65201d2c839b3426a7a7dd67a" CHECK (((scenario_id IS NOT NULL) OR (run_item_id IS NOT NULL)))`);
    }

}
