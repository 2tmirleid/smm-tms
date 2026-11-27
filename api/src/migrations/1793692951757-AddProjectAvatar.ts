import { MigrationInterface, QueryRunner } from "typeorm";

export class AddProjectAvatar1793692951757 implements MigrationInterface {
    name = 'AddProjectAvatar1793692951757'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "projects" ADD "avatar" character varying(255)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "projects" DROP COLUMN "avatar"`);
    }

}
