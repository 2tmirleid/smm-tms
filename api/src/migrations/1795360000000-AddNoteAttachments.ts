import {MigrationInterface, QueryRunner} from "typeorm";

export class AddNoteAttachments1795360000000 implements MigrationInterface {
    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('ALTER TABLE attachments ADD note_id integer REFERENCES notes(id) ON DELETE CASCADE');
        await queryRunner.query('CREATE INDEX attachments_note_id_idx ON attachments(note_id)');
        await queryRunner.query('ALTER TABLE attachments DROP CONSTRAINT "CHK_69c3f175948e10df13f1e9713a"');
        await queryRunner.query('ALTER TABLE attachments ADD CONSTRAINT attachments_owner_check CHECK (scenario_id IS NOT NULL OR run_item_id IS NOT NULL OR defect_id IS NOT NULL OR wiki_page_id IS NOT NULL OR wiki_template_id IS NOT NULL OR note_id IS NOT NULL)');
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('DELETE FROM attachments WHERE note_id IS NOT NULL');
        await queryRunner.query('ALTER TABLE attachments DROP CONSTRAINT attachments_owner_check');
        await queryRunner.query('ALTER TABLE attachments DROP COLUMN note_id');
        await queryRunner.query('ALTER TABLE attachments ADD CONSTRAINT "CHK_69c3f175948e10df13f1e9713a" CHECK (scenario_id IS NOT NULL OR run_item_id IS NOT NULL OR defect_id IS NOT NULL OR wiki_page_id IS NOT NULL OR wiki_template_id IS NOT NULL)');
    }
}
