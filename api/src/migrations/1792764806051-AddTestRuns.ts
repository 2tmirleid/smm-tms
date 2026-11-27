import { MigrationInterface, QueryRunner } from "typeorm";

export class AddTestRuns1792764806051 implements MigrationInterface {
    name = 'AddTestRuns1792764806051'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."test_runs_status_enum" AS ENUM('running', 'completed', 'aborted')`);
        await queryRunner.query(`CREATE TABLE "test_runs" ("id" SERIAL NOT NULL, "project_id" integer NOT NULL, "number" integer NOT NULL, "plan_id" integer, "name" character varying(255) NOT NULL, "comment" text, "status" "public"."test_runs_status_enum" NOT NULL DEFAULT 'running', "build" character varying(100), "stand" character varying(100), "deadline" date, "created_by_id" integer, "started_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "finished_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_ec4eca50c7ddfbd0dcf89b46dc6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_3a638f25b21b2f37539afc798e" ON "test_runs"  ("plan_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_8202a6877f6b471cda1a81f1f1" ON "test_runs"  ("project_id", "number") `);
        await queryRunner.query(`CREATE TYPE "public"."test_run_items_type_enum" AS ENUM('case', 'checklist')`);
        await queryRunner.query(`CREATE TYPE "public"."test_run_items_result_enum" AS ENUM('passed', 'failed', 'blocked')`);
        await queryRunner.query(`CREATE TABLE "test_run_items" ("id" SERIAL NOT NULL, "run_id" integer NOT NULL, "scenario_id" integer, "number" integer NOT NULL, "scenario_version" integer NOT NULL, "type" "public"."test_run_items_type_enum" NOT NULL, "title" character varying(500) NOT NULL, "description" text, "preconditions" text, "steps" jsonb NOT NULL DEFAULT '[]', "expected_result" text, "position" integer NOT NULL DEFAULT '0', "assignee_id" integer, "step_results" jsonb NOT NULL DEFAULT '[]', "result" "public"."test_run_items_result_enum", "comment" text, "started_at" TIMESTAMP WITH TIME ZONE, "finished_at" TIMESTAMP WITH TIME ZONE, "executed_by_id" integer, CONSTRAINT "PK_5d2a24d659fcb6f67cbe1cb6c96" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_5841d72f7f35248f018ae8ca67" ON "test_run_items"  ("scenario_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_248969d80de3acce2b96f83659" ON "test_run_items"  ("assignee_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_5431968a8511194c4730898d0f" ON "test_run_items"  ("run_id", "number") `);
        // Вложения сценариев становятся общими: файл принадлежит сценарию или результату в прогоне.
        // Таблицу переименовываем, а не пересоздаём — загруженные файлы остаются на месте
        await queryRunner.query(`ALTER TABLE "scenario_attachments" RENAME TO "attachments"`);
        await queryRunner.query(`ALTER SEQUENCE "scenario_attachments_id_seq" RENAME TO "attachments_id_seq"`);
        await queryRunner.query(`ALTER TABLE "attachments" RENAME CONSTRAINT "PK_9ad7b2e029811f4aede0a272aa7" TO "PK_5e1f050bcff31e3084a1d662412"`);
        await queryRunner.query(`ALTER TABLE "attachments" RENAME CONSTRAINT "FK_7bfdf19f9e8d7ca9f599f76e769" TO "FK_bfe5fe9df14757d8867563dbe76"`);
        await queryRunner.query(`ALTER TABLE "attachments" RENAME CONSTRAINT "FK_d979e97a2559a942095d31105d5" TO "FK_70a38fc450d3b433c86b67e69d6"`);
        await queryRunner.query(`ALTER INDEX "IDX_7bfdf19f9e8d7ca9f599f76e76" RENAME TO "IDX_bfe5fe9df14757d8867563dbe7"`);
        await queryRunner.query(`ALTER TABLE "attachments" ALTER COLUMN "scenario_id" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "attachments" ADD "run_item_id" integer`);
        await queryRunner.query(`ALTER TABLE "attachments" ADD "step_index" integer`);
        await queryRunner.query(`ALTER TABLE "attachments" ADD CONSTRAINT "CHK_f65201d2c839b3426a7a7dd67a" CHECK ("scenario_id" IS NOT NULL OR "run_item_id" IS NOT NULL)`);
        await queryRunner.query(`CREATE INDEX "IDX_b48e1f21ba745a91b3af2f9a5e" ON "attachments"  ("run_item_id") `);
        await queryRunner.query(`ALTER TABLE "projects" ADD "run_seq" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "test_runs" ADD CONSTRAINT "FK_82219ccc789b187ed4eb362c734" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "test_runs" ADD CONSTRAINT "FK_3a638f25b21b2f37539afc798e6" FOREIGN KEY ("plan_id") REFERENCES "test_plans"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "test_runs" ADD CONSTRAINT "FK_77575dcaecce13f764744ab7411" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "test_run_items" ADD CONSTRAINT "FK_21f35617709d6a6414fb48149f3" FOREIGN KEY ("run_id") REFERENCES "test_runs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "test_run_items" ADD CONSTRAINT "FK_5841d72f7f35248f018ae8ca675" FOREIGN KEY ("scenario_id") REFERENCES "scenarios"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "test_run_items" ADD CONSTRAINT "FK_248969d80de3acce2b96f836594" FOREIGN KEY ("assignee_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "test_run_items" ADD CONSTRAINT "FK_46080af956d55265bf79095dcb4" FOREIGN KEY ("executed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "attachments" ADD CONSTRAINT "FK_b48e1f21ba745a91b3af2f9a5ed" FOREIGN KEY ("run_item_id") REFERENCES "test_run_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "attachments" DROP CONSTRAINT "FK_b48e1f21ba745a91b3af2f9a5ed"`);
        await queryRunner.query(`ALTER TABLE "test_run_items" DROP CONSTRAINT "FK_46080af956d55265bf79095dcb4"`);
        await queryRunner.query(`ALTER TABLE "test_run_items" DROP CONSTRAINT "FK_248969d80de3acce2b96f836594"`);
        await queryRunner.query(`ALTER TABLE "test_run_items" DROP CONSTRAINT "FK_5841d72f7f35248f018ae8ca675"`);
        await queryRunner.query(`ALTER TABLE "test_run_items" DROP CONSTRAINT "FK_21f35617709d6a6414fb48149f3"`);
        await queryRunner.query(`ALTER TABLE "test_runs" DROP CONSTRAINT "FK_77575dcaecce13f764744ab7411"`);
        await queryRunner.query(`ALTER TABLE "test_runs" DROP CONSTRAINT "FK_3a638f25b21b2f37539afc798e6"`);
        await queryRunner.query(`ALTER TABLE "test_runs" DROP CONSTRAINT "FK_82219ccc789b187ed4eb362c734"`);
        await queryRunner.query(`ALTER TABLE "projects" DROP COLUMN "run_seq"`);
        // Вложения результатов прогонов исчезают вместе с прогонами; их файлы на диске остаются сиротами
        await queryRunner.query(`DELETE FROM "attachments" WHERE "scenario_id" IS NULL`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b48e1f21ba745a91b3af2f9a5e"`);
        await queryRunner.query(`ALTER TABLE "attachments" DROP CONSTRAINT "CHK_f65201d2c839b3426a7a7dd67a"`);
        await queryRunner.query(`ALTER TABLE "attachments" DROP COLUMN "step_index"`);
        await queryRunner.query(`ALTER TABLE "attachments" DROP COLUMN "run_item_id"`);
        await queryRunner.query(`ALTER TABLE "attachments" ALTER COLUMN "scenario_id" SET NOT NULL`);
        await queryRunner.query(`ALTER INDEX "IDX_bfe5fe9df14757d8867563dbe7" RENAME TO "IDX_7bfdf19f9e8d7ca9f599f76e76"`);
        await queryRunner.query(`ALTER TABLE "attachments" RENAME CONSTRAINT "FK_70a38fc450d3b433c86b67e69d6" TO "FK_d979e97a2559a942095d31105d5"`);
        await queryRunner.query(`ALTER TABLE "attachments" RENAME CONSTRAINT "FK_bfe5fe9df14757d8867563dbe76" TO "FK_7bfdf19f9e8d7ca9f599f76e769"`);
        await queryRunner.query(`ALTER TABLE "attachments" RENAME CONSTRAINT "PK_5e1f050bcff31e3084a1d662412" TO "PK_9ad7b2e029811f4aede0a272aa7"`);
        await queryRunner.query(`ALTER SEQUENCE "attachments_id_seq" RENAME TO "scenario_attachments_id_seq"`);
        await queryRunner.query(`ALTER TABLE "attachments" RENAME TO "scenario_attachments"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5431968a8511194c4730898d0f"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_248969d80de3acce2b96f83659"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5841d72f7f35248f018ae8ca67"`);
        await queryRunner.query(`DROP TABLE "test_run_items"`);
        await queryRunner.query(`DROP TYPE "public"."test_run_items_result_enum"`);
        await queryRunner.query(`DROP TYPE "public"."test_run_items_type_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_8202a6877f6b471cda1a81f1f1"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_3a638f25b21b2f37539afc798e"`);
        await queryRunner.query(`DROP TABLE "test_runs"`);
        await queryRunner.query(`DROP TYPE "public"."test_runs_status_enum"`);
    }

}
