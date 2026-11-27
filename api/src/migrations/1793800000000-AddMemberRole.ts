import { MigrationInterface, QueryRunner } from "typeorm";

/** Роль «Участник» (member): в проекте ему открыта только вики */
export class AddMemberRole1793800000000 implements MigrationInterface {
    name = 'AddMemberRole1793800000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TYPE "public"."project_members_role_enum" ADD VALUE IF NOT EXISTS 'member'`);
    }

    // Значение из enum в Postgres не убрать: тип пересоздаётся, «Участники» выходят из проектов
    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DELETE FROM "project_members" WHERE "role" = 'member'`);
        await queryRunner.query(`DROP INDEX "public"."UQ_project_members_one_lead"`);
        await queryRunner.query(`ALTER TYPE "public"."project_members_role_enum" RENAME TO "project_members_role_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."project_members_role_enum" AS ENUM('lead', 'qa', 'aqa', 'analyst')`);
        await queryRunner.query(`ALTER TABLE "project_members" ALTER COLUMN "role" TYPE "public"."project_members_role_enum" USING "role"::"text"::"public"."project_members_role_enum"`);
        await queryRunner.query(`DROP TYPE "public"."project_members_role_enum_old"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_project_members_one_lead" ON "project_members" ("project_id") WHERE "role" = 'lead'`);
    }
}
