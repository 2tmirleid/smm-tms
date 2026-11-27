// Сравнение двух версий страницы вики: блоки документа (заголовки, абзацы, пункты списков, строки таблиц…) — по строкам,
// изменённые блоки — по словам. Для «Истории версий»

// Больше — LCS считать дорого: тогда показываем блоки целиком как удалённые и добавленные
const MAX_CELLS = 4_000_000

const ATOM_LABELS = {
    tmsScenario: (attrs) => `[${attrs.label || 'сценарий'}]`,
    tmsDefect: (attrs) => `[${attrs.label || 'дефект'}]`,
    wikiImage: (attrs) => `[картинка${attrs.alt ? `: ${attrs.alt}` : ''}]`,
    hardBreak: () => ' ',
}

const BLOCK_LABELS = {
    tmsScenarios: (attrs) => `Сценарии: ${attrs.label || 'папка'}`,
    tmsDefects: (attrs) => `Дефекты${attrs.label ? `: ${attrs.label}` : ''}`,
    tmsRun: (attrs) => `Прогон ${attrs.label || ''}`.trim(),
    tmsPlan: (attrs) => `Тест-план ${attrs.label || ''}`.trim(),
    wikiImage: (attrs) => `Картинка${attrs.alt ? `: ${attrs.alt}` : ''}`,
    horizontalRule: () => '———',
}

/** Текст строчного содержимого: текст, подписи элементов TMS и картинок */
function inlineText(node) {
    if (node.type === 'text') return node.text ?? ''
    if (ATOM_LABELS[node.type]) return ATOM_LABELS[node.type](node.attrs ?? {})
    return (node.content ?? []).map(inlineText).join('')
}

/**
 * Документ TipTap → плоский список блоков { kind, text }: kind — h2, h3, p, li, task, quote, code, callout, row, element.
 * Вложенные списки, выноски и цитаты раскрываются в свои абзацы
 */
export function blocksOf(doc, context = 'p') {
    const blocks = []
    for (const node of doc?.content ?? []) {
        const attrs = node.attrs ?? {}
        switch (node.type) {
            case 'heading':
                blocks.push({ kind: `h${attrs.level ?? 2}`, text: inlineText(node) })
                break
            case 'paragraph':
                blocks.push({ kind: context, text: inlineText(node) })
                break
            case 'codeBlock':
                blocks.push({ kind: 'code', text: inlineText(node) })
                break
            case 'bulletList':
            case 'orderedList':
                blocks.push(...blocksOf(node, 'li'))
                break
            case 'taskList':
                blocks.push(...blocksOf(node, 'task'))
                break
            case 'listItem':
                blocks.push(...blocksOf(node, 'li'))
                break
            case 'taskItem':
                for (const block of blocksOf(node, 'task')) blocks.push({ ...block, done: attrs.checked })
                break
            case 'blockquote':
                blocks.push(...blocksOf(node, 'quote'))
                break
            case 'callout':
                if (attrs.title) blocks.push({ kind: 'callout', text: attrs.title })
                blocks.push(...blocksOf(node, 'callout'))
                break
            case 'table':
                for (const row of node.content ?? []) {
                    blocks.push({ kind: 'row', text: (row.content ?? []).map((cell) => inlineText(cell).trim()).join(' | ') })
                }
                break
            default:
                if (BLOCK_LABELS[node.type]) blocks.push({ kind: 'element', text: BLOCK_LABELS[node.type](attrs) })
                else if (node.content) blocks.push(...blocksOf(node, context))
        }
    }
    return blocks.filter((block) => block.text.trim() || block.kind === 'element')
}

/** Пары совпадающих элементов (LCS): [[i, j], …] по возрастанию */
function commonPairs(a, b, equal) {
    const n = a.length
    const m = b.length
    if (n * m > MAX_CELLS) return []
    const table = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
    for (let i = n - 1; i >= 0; i -= 1) {
        for (let j = m - 1; j >= 0; j -= 1) {
            table[i][j] = equal(a[i], b[j]) ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
        }
    }
    const pairs = []
    for (let i = 0, j = 0; i < n && j < m;) {
        if (equal(a[i], b[j])) {
            pairs.push([i, j])
            i += 1
            j += 1
        } else if (table[i + 1][j] >= table[i][j + 1]) i += 1
        else j += 1
    }
    return pairs
}

/** Части текста: { text, change: 'same' | 'add' | 'del' } — по словам; знаки препинания и пробелы — отдельно от слов */
export function diffWords(before, after) {
    const tokenize = (text) => text.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? []
    const a = tokenize(before)
    const b = tokenize(after)
    const parts = []
    const push = (text, change) => {
        const last = parts.at(-1)
        if (last?.change === change) last.text += text
        else parts.push({ text, change })
    }
    let i = 0
    let j = 0
    for (const [pi, pj] of [...commonPairs(a, b, (x, y) => x === y), [a.length, b.length]]) {
        while (i < pi) push(a[i++], 'del')
        while (j < pj) push(b[j++], 'add')
        if (pi < a.length) push(a[pi], 'same')
        i = pi + 1
        j = pj + 1
    }
    return parts
}

/**
 * Изменения между версиями: [{ change: 'same' | 'add' | 'del' | 'edit', kind, text, parts? }].
 * Подряд удалённые и добавленные блоки одного вида сопоставляются попарно и сравниваются по словам (edit)
 */
export function diffBlocks(beforeDoc, afterDoc) {
    const a = blocksOf(beforeDoc)
    const b = blocksOf(afterDoc)
    const result = []
    let i = 0
    let j = 0
    for (const [pi, pj] of [...commonPairs(a, b, (x, y) => x.kind === y.kind && x.text === y.text), [a.length, b.length]]) {
        const removed = a.slice(i, pi)
        const added = b.slice(j, pj)
        const paired = Math.min(removed.length, added.length)
        for (let k = 0; k < paired; k += 1) {
            if (removed[k].kind === added[k].kind) {
                result.push({ change: 'edit', kind: added[k].kind, text: added[k].text, parts: diffWords(removed[k].text, added[k].text) })
            } else {
                result.push({ change: 'del', ...removed[k] }, { change: 'add', ...added[k] })
            }
        }
        for (const block of removed.slice(paired)) result.push({ change: 'del', ...block })
        for (const block of added.slice(paired)) result.push({ change: 'add', ...block })
        if (pi < a.length) result.push({ change: 'same', ...b[pj] })
        i = pi + 1
        j = pj + 1
    }
    return result
}

/** Сколько блоков добавлено, удалено и изменено — для подписи «+3 −1 ~2» */
export function diffStats(blocks) {
    const count = (change) => blocks.filter((block) => block.change === change).length
    return { added: count('add'), removed: count('del'), edited: count('edit') }
}
