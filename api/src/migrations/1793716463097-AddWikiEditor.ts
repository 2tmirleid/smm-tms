import { MigrationInterface, QueryRunner } from "typeorm";

export class AddWikiEditor1793716463097 implements MigrationInterface {
    name = 'AddWikiEditor1793716463097'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "attachments" DROP CONSTRAINT "CHK_e958ef8cd8ecceb7e2b39f9f9e"`);
        await queryRunner.query(`CREATE TABLE "wiki_page_versions" ("id" SERIAL NOT NULL, "page_id" integer NOT NULL, "version" integer NOT NULL, "title" character varying(255) NOT NULL, "content" jsonb NOT NULL, "change_note" text, "author_id" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_7358335635e9192ce761a7c2a75" UNIQUE ("page_id", "version"), CONSTRAINT "PK_82ba648b85af5170e933a0cb838" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" ADD "tags" text array NOT NULL DEFAULT '{}'`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" ADD "change_note" text`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" ADD "linked_page_ids" integer array NOT NULL DEFAULT '{}'`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" ADD "draft" jsonb`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" ADD "draft_saved_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" ADD "draft_by_id" integer`);
        await queryRunner.query(`ALTER TABLE "attachments" ADD "wiki_page_id" integer`);
        await queryRunner.query(`CREATE INDEX "IDX_17d8143bae06bfd778a8df98ea" ON "attachments"  ("wiki_page_id") `);
        await queryRunner.query(`ALTER TABLE "attachments" ADD CONSTRAINT "CHK_8646c710a0dc918154837375b5" CHECK ("scenario_id" IS NOT NULL OR "run_item_id" IS NOT NULL OR "defect_id" IS NOT NULL OR "wiki_page_id" IS NOT NULL)`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" ADD CONSTRAINT "FK_e5edc3025b861fc6132a8f1d522" FOREIGN KEY ("draft_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "attachments" ADD CONSTRAINT "FK_17d8143bae06bfd778a8df98ea4" FOREIGN KEY ("wiki_page_id") REFERENCES "wiki_pages"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wiki_page_versions" ADD CONSTRAINT "FK_0d8763ce5ecf46c5d8a18da2180" FOREIGN KEY ("page_id") REFERENCES "wiki_pages"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wiki_page_versions" ADD CONSTRAINT "FK_7e0538e758c05136fd5be97f327" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "wiki_page_versions" DROP CONSTRAINT "FK_7e0538e758c05136fd5be97f327"`);
        await queryRunner.query(`ALTER TABLE "wiki_page_versions" DROP CONSTRAINT "FK_0d8763ce5ecf46c5d8a18da2180"`);
        await queryRunner.query(`ALTER TABLE "attachments" DROP CONSTRAINT "FK_17d8143bae06bfd778a8df98ea4"`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" DROP CONSTRAINT "FK_e5edc3025b861fc6132a8f1d522"`);
        await queryRunner.query(`ALTER TABLE "attachments" DROP CONSTRAINT "CHK_8646c710a0dc918154837375b5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_17d8143bae06bfd778a8df98ea"`);
        await queryRunner.query(`ALTER TABLE "attachments" DROP COLUMN "wiki_page_id"`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" DROP COLUMN "draft_by_id"`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" DROP COLUMN "draft_saved_at"`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" DROP COLUMN "draft"`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" DROP COLUMN "linked_page_ids"`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" DROP COLUMN "change_note"`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" DROP COLUMN "tags"`);
        await queryRunner.query(`DROP TABLE "wiki_page_versions"`);
        await queryRunner.query(`ALTER TABLE "attachments" ADD CONSTRAINT "CHK_e958ef8cd8ecceb7e2b39f9f9e" CHECK (((scenario_id IS NOT NULL) OR (run_item_id IS NOT NULL) OR (defect_id IS NOT NULL)))`);
    }

}
