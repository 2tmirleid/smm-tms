import {MigrationInterface, QueryRunner} from "typeorm";

const attachmentOwners = 'scenario_id IS NOT NULL OR run_item_id IS NOT NULL OR defect_id IS NOT NULL OR wiki_page_id IS NOT NULL OR wiki_template_id IS NOT NULL OR note_id IS NOT NULL';

export class AddProjectTasks1795700000000 implements MigrationInterface {
    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('ALTER TABLE projects ADD COLUMN task_seq integer NOT NULL DEFAULT 0');
        await queryRunner.query(`CREATE TABLE tasks (
            id serial PRIMARY KEY,
            project_id integer NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
            number integer NOT NULL,
            title varchar(500) NOT NULL,
            status varchar(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'review', 'done')),
            type varchar(20) NOT NULL DEFAULT 'task' CHECK (type IN ('task', 'bug')),
            priority varchar(20) NOT NULL DEFAULT 'low' CHECK (priority IN ('low', 'important', 'critical')),
            description text NOT NULL DEFAULT '',
            author_id integer REFERENCES users(id) ON DELETE SET NULL,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            CONSTRAINT tasks_project_number_key UNIQUE (project_id, number)
        )`);
        await queryRunner.query(`CREATE TABLE task_assignees (
            task_id integer NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
            user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            PRIMARY KEY (task_id, user_id)
        )`);
        await queryRunner.query(`CREATE TABLE task_links (
            project_id integer NOT NULL,
            first_number integer NOT NULL,
            second_number integer NOT NULL,
            PRIMARY KEY (project_id, first_number, second_number),
            CONSTRAINT task_links_order_check CHECK (first_number < second_number),
            CONSTRAINT task_links_first_fk FOREIGN KEY (project_id, first_number) REFERENCES tasks(project_id, number) ON DELETE CASCADE,
            CONSTRAINT task_links_second_fk FOREIGN KEY (project_id, second_number) REFERENCES tasks(project_id, number) ON DELETE CASCADE
        )`);
        await queryRunner.query('CREATE INDEX task_links_second_idx ON task_links(project_id, second_number)');
        await queryRunner.query(`CREATE TABLE task_comments (
            id serial PRIMARY KEY,
            task_id integer NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
            author_id integer REFERENCES users(id) ON DELETE SET NULL,
            body text NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        )`);
        await queryRunner.query('CREATE INDEX task_comments_task_id_idx ON task_comments(task_id)');
        await queryRunner.query('ALTER TABLE attachments ADD task_id integer REFERENCES tasks(id) ON DELETE CASCADE');
        await queryRunner.query('CREATE INDEX attachments_task_id_idx ON attachments(task_id)');
        await queryRunner.query('ALTER TABLE attachments DROP CONSTRAINT attachments_owner_check');
        await queryRunner.query(`ALTER TABLE attachments ADD CONSTRAINT attachments_owner_check CHECK (${attachmentOwners} OR task_id IS NOT NULL)`);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('DELETE FROM attachments WHERE task_id IS NOT NULL');
        await queryRunner.query('ALTER TABLE attachments DROP CONSTRAINT attachments_owner_check');
        await queryRunner.query('ALTER TABLE attachments DROP COLUMN task_id');
        await queryRunner.query(`ALTER TABLE attachments ADD CONSTRAINT attachments_owner_check CHECK (${attachmentOwners})`);
        await queryRunner.query('DROP TABLE task_comments, task_links, task_assignees, tasks');
        await queryRunner.query('ALTER TABLE projects DROP COLUMN task_seq');
    }
}
