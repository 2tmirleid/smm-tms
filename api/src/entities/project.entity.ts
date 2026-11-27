import {Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn, VirtualColumn} from "typeorm";
import {ProjectMemberEntity} from "./project.member.entity.js";

/** Палитра плашек проектов; оттенки задаёт клиент */
export const PROJECT_COLORS = ['indigo', 'teal', 'brown', 'violet', 'rose', 'orange', 'green', 'slate'] as const;
export type ProjectColor = typeof PROJECT_COLORS[number];

@Entity({name: 'projects'})
export class ProjectEntity {
    @PrimaryGeneratedColumn()
    id: number;

    // Префикс номеров сущностей (BILL-3321), после создания не меняется
    @Column({
        nullable: false,
        unique: true,
        type: 'varchar',
        length: 10,
    })
    key: string;

    @Column({
        nullable: false,
        type: 'varchar',
        length: 255,
    })
    name: string;

    @Column({
        nullable: true,
        type: 'text',
    })
    description: string | null;

    @Column({
        nullable: false,
        type: 'varchar',
        length: 20,
    })
    color: ProjectColor;

    // Имя файла в UPLOAD_DIR/avatars, как у аватара пользователя; null — плитка с буквой цвета color
    @Column({
        nullable: true,
        type: 'varchar',
        length: 255,
    })
    avatar: string | null;

    @Column({
        name: 'archived_at',
        nullable: true,
        type: 'timestamptz',
    })
    archivedAt: Date | null;

    @OneToMany(() => ProjectMemberEntity, (member) => member.project)
    members: ProjectMemberEntity[];

    // Последний выданный номер сценария: номера не переиспользуются, даже если сценарий удалили
    @Column({
        name: 'scenario_seq',
        nullable: false,
        type: 'int',
        default: 0,
        select: false,
    })
    scenarioSeq: number;

    // То же для прогонов: RUN-418
    @Column({
        name: 'run_seq',
        nullable: false,
        type: 'int',
        default: 0,
        select: false,
    })
    runSeq: number;

    // То же для дефектов: BUG-12
    @Column({
        name: 'defect_seq',
        nullable: false,
        type: 'int',
        default: 0,
        select: false,
    })
    defectSeq: number;

    @Column({name: 'task_seq', type: 'int', default: 0, select: false})
    taskSeq: number;

    // Для подписи «BILL · 484 сценария» в переключателе и счётчика в сайдбаре
    @VirtualColumn({
        type: 'int',
        query: (alias) => `SELECT COUNT(*) FROM scenarios s WHERE s.project_id = ${alias}.id`,
        transformer: {from: Number, to: Number},
    })
    scenariosCount: number;

    // Для счётчика «Тест-планы» в сайдбаре: архивные не считаем
    @VirtualColumn({
        type: 'int',
        query: (alias) => `SELECT COUNT(*) FROM test_plans p WHERE p.project_id = ${alias}.id AND p.archived_at IS NULL`,
        transformer: {from: Number, to: Number},
    })
    plansCount: number;

    // Для счётчика «Прогоны» в сайдбаре: только идущие сейчас
    @VirtualColumn({
        type: 'int',
        query: (alias) => `SELECT COUNT(*) FROM test_runs r WHERE r.project_id = ${alias}.id AND r.status = 'running'`,
        transformer: {from: Number, to: Number},
    })
    activeRunsCount: number;

    // Для счётчика «Дефекты» в сайдбаре: открытые — не закрытые и не отклонённые
    @VirtualColumn({
        type: 'int',
        query: (alias) => `SELECT COUNT(*) FROM defects d WHERE d.project_id = ${alias}.id AND d.status NOT IN ('closed', 'rejected')`,
        transformer: {from: Number, to: Number},
    })
    openDefectsCount: number;

    @CreateDateColumn({
        name: 'created_at',
        type: 'timestamptz',
    })
    createdAt: Date;

    @UpdateDateColumn({
        name: 'updated_at',
        type: 'timestamptz',
    })
    updatedAt: Date;
}
