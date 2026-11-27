import { MigrationInterface, QueryRunner } from "typeorm";

export class AddTestPlans1792761594263 implements MigrationInterface {
    name = 'AddTestPlans1792761594263'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."test_plans_status_enum" AS ENUM('draft', 'planned', 'in_progress', 'completed')`);
        await queryRunner.query(`CREATE TABLE "test_plans" ("id" SERIAL NOT NULL, "project_id" integer NOT NULL, "name" character varying(255) NOT NULL, "description" text, "status" "public"."test_plans_status_enum" NOT NULL DEFAULT 'draft', "deadline" date, "build" character varying(100), "stand" character varying(100), "archived_at" TIMESTAMP WITH TIME ZONE, "created_by_id" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_f78f514fcf701ae8e387f129748" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_d0a95c87737fabda05d7bf8b32" ON "test_plans"  ("project_id") `);
        await queryRunner.query(`CREATE TABLE "test_plan_items" ("plan_id" integer NOT NULL, "scenario_id" integer NOT NULL, "assignee_id" integer, "added_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_4498f60b7f9bb1899eb10127c92" PRIMARY KEY ("plan_id", "scenario_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_dfe46ba1a948b784467d57a4bf" ON "test_plan_items"  ("scenario_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_e64c61e604a7247347d6e4e21a" ON "test_plan_items"  ("assignee_id") `);
        await queryRunner.query(`ALTER TABLE "test_plans" ADD CONSTRAINT "FK_d0a95c87737fabda05d7bf8b329" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "test_plans" ADD CONSTRAINT "FK_d5793cd02a0b8d175b567d6816f" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "test_plan_items" ADD CONSTRAINT "FK_cd31d50f4db8358c1f7eb363102" FOREIGN KEY ("plan_id") REFERENCES "test_plans"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "test_plan_items" ADD CONSTRAINT "FK_dfe46ba1a948b784467d57a4bfa" FOREIGN KEY ("scenario_id") REFERENCES "scenarios"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "test_plan_items" ADD CONSTRAINT "FK_e64c61e604a7247347d6e4e21af" FOREIGN KEY ("assignee_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "test_plan_items" DROP CONSTRAINT "FK_e64c61e604a7247347d6e4e21af"`);
        await queryRunner.query(`ALTER TABLE "test_plan_items" DROP CONSTRAINT "FK_dfe46ba1a948b784467d57a4bfa"`);
        await queryRunner.query(`ALTER TABLE "test_plan_items" DROP CONSTRAINT "FK_cd31d50f4db8358c1f7eb363102"`);
        await queryRunner.query(`ALTER TABLE "test_plans" DROP CONSTRAINT "FK_d5793cd02a0b8d175b567d6816f"`);
        await queryRunner.query(`ALTER TABLE "test_plans" DROP CONSTRAINT "FK_d0a95c87737fabda05d7bf8b329"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e64c61e604a7247347d6e4e21a"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_dfe46ba1a948b784467d57a4bf"`);
        await queryRunner.query(`DROP TABLE "test_plan_items"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d0a95c87737fabda05d7bf8b32"`);
        await queryRunner.query(`DROP TABLE "test_plans"`);
        await queryRunner.query(`DROP TYPE "public"."test_plans_status_enum"`);
    }

}
