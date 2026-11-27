import { MigrationInterface, QueryRunner } from "typeorm";

export class AddWiki1793714540248 implements MigrationInterface {
    name = 'AddWiki1793714540248'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "wiki_sections" ("id" SERIAL NOT NULL, "project_id" integer NOT NULL, "parent_id" integer, "name" character varying(255) NOT NULL, "position" integer NOT NULL DEFAULT '0', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_5f8630d0a772d29db7dc796de5b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_62d01c8c5841ee647f60b155ef" ON "wiki_sections"  ("project_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_7aa64cc9c0267b9a1f04118f32" ON "wiki_sections"  ("parent_id") `);
        await queryRunner.query(`CREATE TABLE "wiki_pages" ("id" SERIAL NOT NULL, "project_id" integer NOT NULL, "section_id" integer, "title" character varying(255) NOT NULL, "content" jsonb NOT NULL DEFAULT '{"type":"doc"}', "content_text" text NOT NULL DEFAULT '', "position" integer NOT NULL DEFAULT '0', "owner_id" integer, "created_by_id" integer, "edited_by_id" integer, "edited_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "version" integer NOT NULL DEFAULT '0', "published_at" TIMESTAMP WITH TIME ZONE, "review_interval_months" integer, "reviewed_at" TIMESTAMP WITH TIME ZONE, "outdated_at" TIMESTAMP WITH TIME ZONE, "outdated_reason" text, "outdated_by_id" integer, "pinned_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_ff448f4c3a7b7a87331e2e8eddb" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_964d5f9a357053d7e8f3176b16" ON "wiki_pages"  ("project_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_d1bde6eda7bf9e651d76108da8" ON "wiki_pages"  ("section_id") `);
        await queryRunner.query(`CREATE TABLE "wiki_comments" ("id" SERIAL NOT NULL, "page_id" integer NOT NULL, "author_id" integer, "body" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_83af4093aa52dcab2b951440830" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_4a26c804eb18a6256491e2fb8a" ON "wiki_comments"  ("page_id") `);
        await queryRunner.query(`ALTER TABLE "wiki_sections" ADD CONSTRAINT "FK_62d01c8c5841ee647f60b155ef4" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wiki_sections" ADD CONSTRAINT "FK_7aa64cc9c0267b9a1f04118f32f" FOREIGN KEY ("parent_id") REFERENCES "wiki_sections"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" ADD CONSTRAINT "FK_964d5f9a357053d7e8f3176b16b" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" ADD CONSTRAINT "FK_d1bde6eda7bf9e651d76108da89" FOREIGN KEY ("section_id") REFERENCES "wiki_sections"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" ADD CONSTRAINT "FK_cd4560f22bc916975be9663cc5c" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" ADD CONSTRAINT "FK_3b09284cd41b79d0595ba934152" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" ADD CONSTRAINT "FK_182fff112c643356205046a532a" FOREIGN KEY ("edited_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" ADD CONSTRAINT "FK_40751147c7336f774f8aa4851fc" FOREIGN KEY ("outdated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wiki_comments" ADD CONSTRAINT "FK_4a26c804eb18a6256491e2fb8a7" FOREIGN KEY ("page_id") REFERENCES "wiki_pages"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wiki_comments" ADD CONSTRAINT "FK_250b3a9e5960a7264f153bf0352" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "wiki_comments" DROP CONSTRAINT "FK_250b3a9e5960a7264f153bf0352"`);
        await queryRunner.query(`ALTER TABLE "wiki_comments" DROP CONSTRAINT "FK_4a26c804eb18a6256491e2fb8a7"`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" DROP CONSTRAINT "FK_40751147c7336f774f8aa4851fc"`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" DROP CONSTRAINT "FK_182fff112c643356205046a532a"`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" DROP CONSTRAINT "FK_3b09284cd41b79d0595ba934152"`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" DROP CONSTRAINT "FK_cd4560f22bc916975be9663cc5c"`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" DROP CONSTRAINT "FK_d1bde6eda7bf9e651d76108da89"`);
        await queryRunner.query(`ALTER TABLE "wiki_pages" DROP CONSTRAINT "FK_964d5f9a357053d7e8f3176b16b"`);
        await queryRunner.query(`ALTER TABLE "wiki_sections" DROP CONSTRAINT "FK_7aa64cc9c0267b9a1f04118f32f"`);
        await queryRunner.query(`ALTER TABLE "wiki_sections" DROP CONSTRAINT "FK_62d01c8c5841ee647f60b155ef4"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4a26c804eb18a6256491e2fb8a"`);
        await queryRunner.query(`DROP TABLE "wiki_comments"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d1bde6eda7bf9e651d76108da8"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_964d5f9a357053d7e8f3176b16"`);
        await queryRunner.query(`DROP TABLE "wiki_pages"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7aa64cc9c0267b9a1f04118f32"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_62d01c8c5841ee647f60b155ef"`);
        await queryRunner.query(`DROP TABLE "wiki_sections"`);
    }

}
