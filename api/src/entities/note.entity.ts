import {
    Column,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
    Index,
} from "typeorm";
@Entity("notes")
@Index(["projectId", "userId"])
export class NoteEntity {
    @PrimaryGeneratedColumn() id: number;
    @Column({name: "project_id"}) projectId: number;
    @Column({name: "user_id"}) userId: number;
    @Column({length: 255, default: "Без названия"}) title: string;
    @Column({type: "jsonb", default: {type: "doc", content: []}})
    content: any;
    @Column({type: "varchar", length: 255, nullable: true}) folder:
        string | null;
    @Column({type: "jsonb", default: []}) tags: string[];
    @Column({default: false}) pinned: boolean;
    @Column({default: false}) trashed: boolean;
    @Column({default: 0}) revision: number;
    @UpdateDateColumn({name: "updated_at", type: "timestamptz"})
    updatedAt: Date;
}
