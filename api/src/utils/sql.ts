/** Экранирует %, _ и \ для поиска подстроки через LIKE/ILIKE */
export function escapeLike(value: string): string {
    return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}
