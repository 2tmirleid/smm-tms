import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAgentCredentials1793877617766 implements MigrationInterface {
    name = 'AddAgentCredentials1793877617766'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "agent_credentials" ("user_id" integer NOT NULL, "source" character varying(20) NOT NULL, "username" character varying(255) NOT NULL, "password_sealed" text NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_21ff65df53e79ba63876ae5bc6e" PRIMARY KEY ("user_id", "source"))`);
        await queryRunner.query(`ALTER TABLE "agent_credentials" ADD CONSTRAINT "FK_39cc0498644d4dc153a055f9d81" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "agent_credentials" DROP CONSTRAINT "FK_39cc0498644d4dc153a055f9d81"`);
        await queryRunner.query(`DROP TABLE "agent_credentials"`);
    }

}
