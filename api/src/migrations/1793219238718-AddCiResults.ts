import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCiResults1793219238718 implements MigrationInterface {
    name = 'AddCiResults1793219238718'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "ci_tokens" ("id" SERIAL NOT NULL, "project_id" integer NOT NULL, "name" character varying(100) NOT NULL, "token_hash" character(64) NOT NULL, "hint" character varying(8) NOT NULL, "created_by_id" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "last_used_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_6ae5bf7c5e5351e27df3db61dc0" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_7611cbbb84bb9d02d8a4955335" ON "ci_tokens"  ("project_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_52962b57a695074fcbc1254e72" ON "ci_tokens"  ("token_hash") `);
        await queryRunner.query(`ALTER TABLE "test_runs" ADD "ci" jsonb`);
        await queryRunner.query(`ALTER TABLE "test_run_items" ADD "auto_steps" jsonb`);
        await queryRunner.query(`ALTER TABLE "test_run_items" ADD "auto_result" jsonb`);
        await queryRunner.query(`ALTER TABLE "ci_tokens" ADD CONSTRAINT "FK_7611cbbb84bb9d02d8a4955335d" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ci_tokens" ADD CONSTRAINT "FK_16f74c6e5303fca3152caccc592" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ci_tokens" DROP CONSTRAINT "FK_16f74c6e5303fca3152caccc592"`);
        await queryRunner.query(`ALTER TABLE "ci_tokens" DROP CONSTRAINT "FK_7611cbbb84bb9d02d8a4955335d"`);
        await queryRunner.query(`ALTER TABLE "test_run_items" DROP COLUMN "auto_result"`);
        await queryRunner.query(`ALTER TABLE "test_run_items" DROP COLUMN "auto_steps"`);
        await queryRunner.query(`ALTER TABLE "test_runs" DROP COLUMN "ci"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_52962b57a695074fcbc1254e72"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7611cbbb84bb9d02d8a4955335"`);
        await queryRunner.query(`DROP TABLE "ci_tokens"`);
    }

}
