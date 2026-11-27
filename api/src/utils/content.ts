/** Пустой Markdown храним как null, чтобы «ничего» не отличалось от «пустой строки» */
export function textOrNull(value: string | null | undefined): string | null {
    return value?.trim() || null;
}

/** Теги без регистра и лишних пробелов, без повторов: «Регресс» и «регресс » — один тег */
export function normalizeTags(tags: string[]): string[] {
    return [...new Set(tags.map((tag) => tag.trim().replace(/\s+/g, ' ').toLowerCase()).filter(Boolean))];
}
