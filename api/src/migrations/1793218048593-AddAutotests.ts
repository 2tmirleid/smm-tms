import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAutotests1793218048593 implements MigrationInterface {
    name = 'AddAutotests1793218048593'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "scenarios" ADD "autotest_key" character varying(1000)`);
        await queryRunner.query(`ALTER TABLE "scenarios" ADD "auto_steps" jsonb`);
        await queryRunner.query(`ALTER TYPE "public"."scenarios_type_enum" ADD VALUE 'autotest'`);
        await queryRunner.query(`ALTER TYPE "public"."test_run_items_type_enum" ADD VALUE 'autotest'`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_f7da54945b95510055a08ea695" ON "scenarios"  ("project_id", "autotest_key") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_f7da54945b95510055a08ea695"`);
        // Без автотестов: иначе их тип не привести к старому перечислению
        await queryRunner.query(`DELETE FROM "test_run_items" WHERE "type" = 'autotest'`);
        await queryRunner.query(`DELETE FROM "scenarios" WHERE "type" = 'autotest'`);
        await queryRunner.query(`CREATE TYPE "public"."test_run_items_type_enum_old" AS ENUM('case', 'checklist')`);
        await queryRunner.query(`ALTER TABLE "test_run_items" ALTER COLUMN "type" TYPE "public"."test_run_items_type_enum_old" USING "type"::"text"::"public"."test_run_items_type_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."test_run_items_type_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."test_run_items_type_enum_old" RENAME TO "test_run_items_type_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."scenarios_type_enum_old" AS ENUM('case', 'checklist')`);
        await queryRunner.query(`ALTER TABLE "scenarios" ALTER COLUMN "type" TYPE "public"."scenarios_type_enum_old" USING "type"::"text"::"public"."scenarios_type_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."scenarios_type_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."scenarios_type_enum_old" RENAME TO "scenarios_type_enum"`);
        await queryRunner.query(`ALTER TABLE "scenarios" DROP COLUMN "auto_steps"`);
        await queryRunner.query(`ALTER TABLE "scenarios" DROP COLUMN "autotest_key"`);
    }

}
