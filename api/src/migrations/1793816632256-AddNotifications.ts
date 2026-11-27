import { MigrationInterface, QueryRunner } from "typeorm";

export class AddNotifications1793816632256 implements MigrationInterface {
    name = 'AddNotifications1793816632256'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "notifications" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "project_id" integer NOT NULL, "type" character varying(40) NOT NULL, "actor_id" integer, "subject_kind" character varying(20) NOT NULL, "subject_id" integer NOT NULL, "data" jsonb NOT NULL DEFAULT '{}', "direct" boolean NOT NULL DEFAULT false, "read_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_42a3b53ed1260d584bca380188" ON "notifications"  ("user_id", "id") `);
        await queryRunner.query(`CREATE TABLE "watches" ("user_id" integer NOT NULL, "subject_kind" character varying(20) NOT NULL, "subject_id" integer NOT NULL, "watching" boolean NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_e2ffd047a6a704a25c278b0b190" PRIMARY KEY ("user_id", "subject_kind", "subject_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_7780070cc7afc18986595a719b" ON "watches"  ("subject_kind", "subject_id") `);
        await queryRunner.query(`ALTER TABLE "users" ADD "notifications_seen_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "notifications" ADD CONSTRAINT "FK_9a8a82462cab47c73d25f49261f" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "notifications" ADD CONSTRAINT "FK_95464140d7dc04d7efb0afd6be0" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "notifications" ADD CONSTRAINT "FK_20f8b51fd9655c0b69feed5efc6" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "watches" ADD CONSTRAINT "FK_6a60edeba6e48e32ba6fb629cd1" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "watches" DROP CONSTRAINT "FK_6a60edeba6e48e32ba6fb629cd1"`);
        await queryRunner.query(`ALTER TABLE "notifications" DROP CONSTRAINT "FK_20f8b51fd9655c0b69feed5efc6"`);
        await queryRunner.query(`ALTER TABLE "notifications" DROP CONSTRAINT "FK_95464140d7dc04d7efb0afd6be0"`);
        await queryRunner.query(`ALTER TABLE "notifications" DROP CONSTRAINT "FK_9a8a82462cab47c73d25f49261f"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "notifications_seen_at"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7780070cc7afc18986595a719b"`);
        await queryRunner.query(`DROP TABLE "watches"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_42a3b53ed1260d584bca380188"`);
        await queryRunner.query(`DROP TABLE "notifications"`);
    }

}
