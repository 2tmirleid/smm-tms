import { MigrationInterface, QueryRunner } from "typeorm";

export class AddWikiTemplates1793732666790 implements MigrationInterface {
    name = 'AddWikiTemplates1793732666790'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "attachments" DROP CONSTRAINT "CHK_8646c710a0dc918154837375b5"`);
        await queryRunner.query(`CREATE TABLE "wiki_templates" ("id" SERIAL NOT NULL, "project_id" integer NOT NULL, "name" character varying(255) NOT NULL, "description" text, "icon" character varying(20) NOT NULL DEFAULT 'file', "page_title" character varying(255) NOT NULL, "content" jsonb NOT NULL, "review_interval_months" integer, "usage_count" integer NOT NULL DEFAULT '0', "source_page_id" integer, "created_by_id" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a85504ff9522f54f2db2a379a26" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_19d5b5cbfb52403e22ee655962" ON "wiki_templates"  ("project_id") `);
        await queryRunner.query(`ALTER TABLE "attachments" ADD "wiki_template_id" integer`);
        await queryRunner.query(`CREATE INDEX "IDX_b75fc0c788fc6ac66e9edcca51" ON "attachments"  ("wiki_template_id") `);
        await queryRunner.query(`ALTER TABLE "attachments" ADD CONSTRAINT "CHK_69c3f175948e10df13f1e9713a" CHECK ("scenario_id" IS NOT NULL OR "run_item_id" IS NOT NULL OR "defect_id" IS NOT NULL OR "wiki_page_id" IS NOT NULL OR "wiki_template_id" IS NOT NULL)`);
        await queryRunner.query(`ALTER TABLE "wiki_templates" ADD CONSTRAINT "FK_19d5b5cbfb52403e22ee655962e" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wiki_templates" ADD CONSTRAINT "FK_b3ddc254ed8d2a16b39fe9f3429" FOREIGN KEY ("source_page_id") REFERENCES "wiki_pages"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wiki_templates" ADD CONSTRAINT "FK_720f9de72e4889f7f51b1954187" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "attachments" ADD CONSTRAINT "FK_b75fc0c788fc6ac66e9edcca51e" FOREIGN KEY ("wiki_template_id") REFERENCES "wiki_templates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "attachments" DROP CONSTRAINT "FK_b75fc0c788fc6ac66e9edcca51e"`);
        await queryRunner.query(`ALTER TABLE "wiki_templates" DROP CONSTRAINT "FK_720f9de72e4889f7f51b1954187"`);
        await queryRunner.query(`ALTER TABLE "wiki_templates" DROP CONSTRAINT "FK_b3ddc254ed8d2a16b39fe9f3429"`);
        await queryRunner.query(`ALTER TABLE "wiki_templates" DROP CONSTRAINT "FK_19d5b5cbfb52403e22ee655962e"`);
        await queryRunner.query(`ALTER TABLE "attachments" DROP CONSTRAINT "CHK_69c3f175948e10df13f1e9713a"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b75fc0c788fc6ac66e9edcca51"`);
        await queryRunner.query(`ALTER TABLE "attachments" DROP COLUMN "wiki_template_id"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_19d5b5cbfb52403e22ee655962"`);
        await queryRunner.query(`DROP TABLE "wiki_templates"`);
        await queryRunner.query(`ALTER TABLE "attachments" ADD CONSTRAINT "CHK_8646c710a0dc918154837375b5" CHECK (((scenario_id IS NOT NULL) OR (run_item_id IS NOT NULL) OR (defect_id IS NOT NULL) OR (wiki_page_id IS NOT NULL)))`);
    }

}
