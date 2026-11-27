import type {EntityManager, EntityTarget, ObjectLiteral} from "typeorm";

/** Позиция для нового элемента — в конец группы соседей */
export async function nextPosition<T extends ObjectLiteral>(
    manager: EntityManager,
    target: EntityTarget<T>,
    where: string,
    params: ObjectLiteral,
): Promise<number> {
    const row = await manager.createQueryBuilder(target, 'item')
        .select('COALESCE(MAX(item.position), -1) + 1', 'next')
        .where(where, params)
        .getRawOne<{next: number}>();
    return Number(row?.next ?? 0);
}

/** Ставит id на место index среди соседей (index за пределами — в конец) */
export function insertAt(siblingIds: number[], id: number, index: number): number[] {
    return insertManyAt(siblingIds, [id], index);
}

/** Ставит ids подряд, в их порядке, на место index среди остальных соседей (index за пределами — в конец) */
export function insertManyAt(siblingIds: number[], ids: number[], index: number): number[] {
    const moving = new Set(ids);
    const rest = siblingIds.filter((siblingId) => !moving.has(siblingId));
    rest.splice(Math.min(Math.max(index, 0), rest.length), 0, ...ids);
    return rest;
}

/** Перенумеровывает позиции группы по порядку ids одним запросом */
export async function savePositions<T extends ObjectLiteral>(manager: EntityManager, target: EntityTarget<T>, ids: number[]): Promise<void> {
    const table = manager.connection.getMetadata(target).tableName;
    await manager.query(
        `UPDATE "${table}" AS item SET position = ordered.position - 1
         FROM unnest($1::int[]) WITH ORDINALITY AS ordered(id, position)
         WHERE item.id = ordered.id`,
        [ids],
    );
}
