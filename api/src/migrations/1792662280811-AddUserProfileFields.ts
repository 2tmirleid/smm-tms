import { MigrationInterface, QueryRunner } from "typeorm";

export class AddUserProfileFields1792662280811 implements MigrationInterface {
    name = 'AddUserProfileFields1792662280811'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "name" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "users" ADD "surname" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "users" ADD "position" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "users" ADD "department" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "users" ADD "team" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "team"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "department"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "position"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "surname"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "name"`);
    }

}
