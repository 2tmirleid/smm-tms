import { MigrationInterface, QueryRunner } from "typeorm";

export class AddScenarios1792738695080 implements MigrationInterface {
    name = 'AddScenarios1792738695080'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "scenario_folders" ("id" SERIAL NOT NULL, "project_id" integer NOT NULL, "parent_id" integer, "name" character varying(255) NOT NULL, "position" integer NOT NULL DEFAULT '0', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_0179814b337068284ad20092985" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_8783d31a855e205418c78c6870" ON "scenario_folders"  ("project_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_cabcb958c87150b3c0f80148cc" ON "scenario_folders"  ("parent_id") `);
        await queryRunner.query(`CREATE TYPE "public"."scenarios_type_enum" AS ENUM('case', 'checklist')`);
        await queryRunner.query(`CREATE TYPE "public"."scenarios_status_enum" AS ENUM('draft', 'review', 'active', 'archived')`);
        await queryRunner.query(`CREATE TYPE "public"."scenarios_priority_enum" AS ENUM('low', 'medium', 'high', 'critical')`);
        await queryRunner.query(`CREATE TABLE "scenarios" ("id" SERIAL NOT NULL, "project_id" integer NOT NULL, "number" integer NOT NULL, "folder_id" integer, "type" "public"."scenarios_type_enum" NOT NULL, "title" character varying(500) NOT NULL, "description" text, "preconditions" text, "steps" jsonb NOT NULL DEFAULT '[]', "expected_result" text, "status" "public"."scenarios_status_enum" NOT NULL DEFAULT 'draft', "priority" "public"."scenarios_priority_enum" NOT NULL DEFAULT 'medium', "owner_id" integer, "reviewer_id" integer, "tags" text array NOT NULL DEFAULT '{}', "position" integer NOT NULL DEFAULT '0', "version" integer NOT NULL DEFAULT '1', "created_by_id" integer, "updated_by_id" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a2af4912aab626639cca306b987" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_021e15e95eff2ad6fefc6dcd94" ON "scenarios"  ("folder_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_f778bb43055ef211b7490efe53" ON "scenarios"  ("project_id", "number") `);
        await queryRunner.query(`CREATE TABLE "scenario_attachments" ("id" SERIAL NOT NULL, "scenario_id" integer NOT NULL, "file_name" character varying(255) NOT NULL, "mime_type" character varying(255) NOT NULL, "size" bigint NOT NULL, "storage_name" character varying(64) NOT NULL, "uploaded_by_id" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_9ad7b2e029811f4aede0a272aa7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_7bfdf19f9e8d7ca9f599f76e76" ON "scenario_attachments"  ("scenario_id") `);
        await queryRunner.query(`CREATE TABLE "scenario_comments" ("id" SERIAL NOT NULL, "scenario_id" integer NOT NULL, "author_id" integer, "body" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_d94e0fce09a08dd545bd6b1ee73" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_f0af5d5a8d4242d98117d10b14" ON "scenario_comments"  ("scenario_id") `);
        await queryRunner.query(`CREATE TABLE "scenario_filters" ("id" SERIAL NOT NULL, "project_id" integer NOT NULL, "user_id" integer NOT NULL, "name" character varying(60) NOT NULL, "criteria" jsonb NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_0943ad5f0477cae6a42f3f0617e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_55df499061b5882978c03f00eb" ON "scenario_filters"  ("user_id", "project_id") `);
        await queryRunner.query(`CREATE TABLE "scenario_versions" ("id" SERIAL NOT NULL, "scenario_id" integer NOT NULL, "version" integer NOT NULL, "author_id" integer, "changes" jsonb NOT NULL DEFAULT '[]', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_0c7b34ad7e0a1e80d1ee0f6ff0b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_7e41ce94599a6c69bf676e169a" ON "scenario_versions"  ("scenario_id", "version") `);
        await queryRunner.query(`CREATE TABLE "shared_steps" ("id" SERIAL NOT NULL, "project_id" integer NOT NULL, "title" character varying(500) NOT NULL, "steps" jsonb NOT NULL DEFAULT '[]', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_c2725cf9245bf95b125b577f43a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_dede89962b246f66df11766e97" ON "shared_steps"  ("project_id") `);
        await queryRunner.query(`ALTER TABLE "projects" ADD "scenario_seq" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "scenario_folders" ADD CONSTRAINT "FK_8783d31a855e205418c78c68705" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenario_folders" ADD CONSTRAINT "FK_cabcb958c87150b3c0f80148ccb" FOREIGN KEY ("parent_id") REFERENCES "scenario_folders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenarios" ADD CONSTRAINT "FK_94b416c1b68e090ce2c53a76b67" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenarios" ADD CONSTRAINT "FK_021e15e95eff2ad6fefc6dcd945" FOREIGN KEY ("folder_id") REFERENCES "scenario_folders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenarios" ADD CONSTRAINT "FK_8550c5306aeee1c092d6ed3abee" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenarios" ADD CONSTRAINT "FK_30b5b9f4c96f0884f35739a936a" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenarios" ADD CONSTRAINT "FK_3f5cd14f874ab10fd58f5acc324" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenarios" ADD CONSTRAINT "FK_f21609fa44e4cf55a49e518ee61" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenario_attachments" ADD CONSTRAINT "FK_7bfdf19f9e8d7ca9f599f76e769" FOREIGN KEY ("scenario_id") REFERENCES "scenarios"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenario_attachments" ADD CONSTRAINT "FK_d979e97a2559a942095d31105d5" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenario_comments" ADD CONSTRAINT "FK_f0af5d5a8d4242d98117d10b146" FOREIGN KEY ("scenario_id") REFERENCES "scenarios"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenario_comments" ADD CONSTRAINT "FK_93b6710cabe04b901e8c02b7c12" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenario_filters" ADD CONSTRAINT "FK_045baf58cd6318ebe1c2a1274dd" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenario_filters" ADD CONSTRAINT "FK_0902045f7413e145c24c9cff8ab" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenario_versions" ADD CONSTRAINT "FK_eb6d69c2e5fc07e186a2176bc75" FOREIGN KEY ("scenario_id") REFERENCES "scenarios"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "scenario_versions" ADD CONSTRAINT "FK_c6b6a05c299a94b0b8eb70b218b" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "shared_steps" ADD CONSTRAINT "FK_dede89962b246f66df11766e979" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "shared_steps" DROP CONSTRAINT "FK_dede89962b246f66df11766e979"`);
        await queryRunner.query(`ALTER TABLE "scenario_versions" DROP CONSTRAINT "FK_c6b6a05c299a94b0b8eb70b218b"`);
        await queryRunner.query(`ALTER TABLE "scenario_versions" DROP CONSTRAINT "FK_eb6d69c2e5fc07e186a2176bc75"`);
        await queryRunner.query(`ALTER TABLE "scenario_filters" DROP CONSTRAINT "FK_0902045f7413e145c24c9cff8ab"`);
        await queryRunner.query(`ALTER TABLE "scenario_filters" DROP CONSTRAINT "FK_045baf58cd6318ebe1c2a1274dd"`);
        await queryRunner.query(`ALTER TABLE "scenario_comments" DROP CONSTRAINT "FK_93b6710cabe04b901e8c02b7c12"`);
        await queryRunner.query(`ALTER TABLE "scenario_comments" DROP CONSTRAINT "FK_f0af5d5a8d4242d98117d10b146"`);
        await queryRunner.query(`ALTER TABLE "scenario_attachments" DROP CONSTRAINT "FK_d979e97a2559a942095d31105d5"`);
        await queryRunner.query(`ALTER TABLE "scenario_attachments" DROP CONSTRAINT "FK_7bfdf19f9e8d7ca9f599f76e769"`);
        await queryRunner.query(`ALTER TABLE "scenarios" DROP CONSTRAINT "FK_f21609fa44e4cf55a49e518ee61"`);
        await queryRunner.query(`ALTER TABLE "scenarios" DROP CONSTRAINT "FK_3f5cd14f874ab10fd58f5acc324"`);
        await queryRunner.query(`ALTER TABLE "scenarios" DROP CONSTRAINT "FK_30b5b9f4c96f0884f35739a936a"`);
        await queryRunner.query(`ALTER TABLE "scenarios" DROP CONSTRAINT "FK_8550c5306aeee1c092d6ed3abee"`);
        await queryRunner.query(`ALTER TABLE "scenarios" DROP CONSTRAINT "FK_021e15e95eff2ad6fefc6dcd945"`);
        await queryRunner.query(`ALTER TABLE "scenarios" DROP CONSTRAINT "FK_94b416c1b68e090ce2c53a76b67"`);
        await queryRunner.query(`ALTER TABLE "scenario_folders" DROP CONSTRAINT "FK_cabcb958c87150b3c0f80148ccb"`);
        await queryRunner.query(`ALTER TABLE "scenario_folders" DROP CONSTRAINT "FK_8783d31a855e205418c78c68705"`);
        await queryRunner.query(`ALTER TABLE "projects" DROP COLUMN "scenario_seq"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_dede89962b246f66df11766e97"`);
        await queryRunner.query(`DROP TABLE "shared_steps"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7e41ce94599a6c69bf676e169a"`);
        await queryRunner.query(`DROP TABLE "scenario_versions"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_55df499061b5882978c03f00eb"`);
        await queryRunner.query(`DROP TABLE "scenario_filters"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f0af5d5a8d4242d98117d10b14"`);
        await queryRunner.query(`DROP TABLE "scenario_comments"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7bfdf19f9e8d7ca9f599f76e76"`);
        await queryRunner.query(`DROP TABLE "scenario_attachments"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f778bb43055ef211b7490efe53"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_021e15e95eff2ad6fefc6dcd94"`);
        await queryRunner.query(`DROP TABLE "scenarios"`);
        await queryRunner.query(`DROP TYPE "public"."scenarios_priority_enum"`);
        await queryRunner.query(`DROP TYPE "public"."scenarios_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."scenarios_type_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_cabcb958c87150b3c0f80148cc"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_8783d31a855e205418c78c6870"`);
        await queryRunner.query(`DROP TABLE "scenario_folders"`);
    }

}
