import {MigrationInterface, QueryRunner} from "typeorm";
export class AddNotes1795000000000 implements MigrationInterface {
    async up(q: QueryRunner): Promise<void> {
        await q.query(`CREATE TABLE notes (
 id SERIAL PRIMARY KEY, project_id integer NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title varchar(255) NOT NULL DEFAULT 'Untitled', content jsonb NOT NULL DEFAULT '{"type":"doc","content":[]}',
 folder varchar(255), tags jsonb NOT NULL DEFAULT '[]', pinned boolean NOT NULL DEFAULT false,
 trashed boolean NOT NULL DEFAULT false, revision integer NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now());
 CREATE TABLE note_folders (id SERIAL PRIMARY KEY, project_id integer NOT NULL REFERENCES projects(id) ON DELETE CASCADE, user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE, name varchar(255) NOT NULL, UNIQUE(project_id,user_id,name));
 CREATE INDEX notes_scope_idx ON notes(project_id,user_id)`);
    }
    async down(q: QueryRunner): Promise<void> {
        await q.query("DROP TABLE note_folders; DROP TABLE notes");
    }
}
