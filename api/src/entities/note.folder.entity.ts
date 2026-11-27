import {Column, Entity, PrimaryGeneratedColumn, Index} from "typeorm";
@Entity("note_folders")
@Index(["projectId", "userId", "name"], {unique: true})
export class NoteFolderEntity {
    @PrimaryGeneratedColumn() id: number;
    @Column({name: "project_id"}) projectId: number;
    @Column({name: "user_id"}) userId: number;
    @Column({length: 255}) name: string;
}
