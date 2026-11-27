import { MigrationInterface, QueryRunner } from "typeorm";

export class AddScenarioLinks1792743499087 implements MigrationInterface {
    name = 'AddScenarioLinks1792743499087'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "scenario_links" ("scenario_id" integer NOT NULL, "related_id" integer NOT NULL, CONSTRAINT "CHK_scenario_links_ordered" CHECK ("scenario_id" < "related_id"), CONSTRAINT "PK_5a9451ea3b83e3c380005fd5e2e" PRIMARY KEY ("scenario_id", "related_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_c42d4cb3a7519c55b025c5a6de" ON "scenario_links"  ("related_id") `);
        await queryRunner.query(`ALTER TABLE "scenarios" ADD "jira_links" text array NOT NULL DEFAULT '{}'`);
        await queryRunner.query(`ALTER TABLE "scenario_links" ADD CONSTRAINT "FK_5b73a073ed9853bf8eaed9d2ae1" FOREIGN KEY ("scenario_id") REFERENCES "scenarios"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenario_links" ADD CONSTRAINT "FK_c42d4cb3a7519c55b025c5a6de1" FOREIGN KEY ("related_id") REFERENCES "scenarios"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "scenario_links" DROP CONSTRAINT "FK_c42d4cb3a7519c55b025c5a6de1"`);
        await queryRunner.query(`ALTER TABLE "scenario_links" DROP CONSTRAINT "FK_5b73a073ed9853bf8eaed9d2ae1"`);
        await queryRunner.query(`ALTER TABLE "scenarios" DROP COLUMN "jira_links"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c42d4cb3a7519c55b025c5a6de"`);
        await queryRunner.query(`DROP TABLE "scenario_links"`);
    }

}
