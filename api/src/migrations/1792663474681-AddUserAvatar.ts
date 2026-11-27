import { MigrationInterface, QueryRunner } from "typeorm";

export class AddUserAvatar1792663474681 implements MigrationInterface {
    name = 'AddUserAvatar1792663474681'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "avatar" character varying(255)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "avatar"`);
    }

}
