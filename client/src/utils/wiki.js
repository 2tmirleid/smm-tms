import { plural } from '@/utils/user'
import { folderOrder, folderPath, foldersByParent } from '@/utils/folders'

// Статусы страницы (api/src/wiki/wiki.content.ts)
export const WIKI_STATUSES = Object.freeze({
    draft: 'Черновик',
    actual: 'Актуально',
    review: 'Пора проверить',
    outdated: 'Устарело',
})

// Как часто владелец перепроверяет страницу; null — никогда
export const REVIEW_INTERVALS = Object.freeze([
    { value: null, label: 'Не перепроверять' },
    { value: 1, label: 'Каждый месяц' },
    { value: 3, label: 'Каждые 3 месяца' },
    { value: 6, label: 'Каждые полгода' },
    { value: 12, label: 'Раз в год' },
])

// Значки шаблонов (api WikiTemplateIcon); картинки — в WikiTemplateIcon
export const TEMPLATE_ICONS = Object.freeze(['file', 'user', 'server', 'target', 'refresh', 'bug', 'book', 'checklist'])

export const pagesLabel = (count) => `${count} ${plural(count, ['страница', 'страницы', 'страниц'])}`
export const authorsLabel = (count) => `${count} ${plural(count, ['автор', 'автора', 'авторов'])}`
export const usageLabel = (count) => `использован ${count} ${plural(count, ['раз', 'раза', 'раз'])}`

/** Страница требует внимания владельца: срок перепроверки прошёл или её отметили устаревшей */
export const needsReview = (page) => page.status === 'review' || page.status === 'outdated'

const byPosition = (a, b) => a.position - b.position || a.id - b.id

/**
 * Строки дерева вики: раздел, под ним вложенные разделы, затем его страницы. count — страниц в разделе
 * со всеми вложенными. При поиске (filtering) разделы без найденных страниц скрыты, остальные раскрыты
 */
export function buildWikiRows({ sections, pages, expanded, filtering }) {
    const childSections = foldersByParent(sections)
    const pagesBySection = new Map()
    for (const page of [...pages].sort(byPosition)) {
        if (!pagesBySection.has(page.sectionId)) pagesBySection.set(page.sectionId, [])
        pagesBySection.get(page.sectionId).push(page)
    }

    const counts = new Map()
    const countIn = (sectionId) => {
        if (!counts.has(sectionId)) {
            const own = pagesBySection.get(sectionId)?.length ?? 0
            counts.set(sectionId, own + (childSections.get(sectionId) ?? []).reduce((sum, section) => sum + countIn(section.id), 0))
        }
        return counts.get(sectionId)
    }

    const rows = []
    const walk = (parentId, depth) => {
        for (const section of childSections.get(parentId) ?? []) {
            const count = countIn(section.id)
            if (filtering && !count) continue
            const open = filtering || expanded.has(section.id)
            rows.push({ kind: 'section', key: `s${section.id}`, section, depth, count, open })
            if (open) walk(section.id, depth + 1)
        }
        for (const page of pagesBySection.get(parentId) ?? []) rows.push({ kind: 'page', key: `p${page.id}`, page, depth })
    }
    walk(null, 0)
    return rows
}

/** Варианты «Раздел» для SelectField: «Без раздела» и разделы в порядке дерева, с путём от корня */
export function sectionOptions(sections) {
    const order = folderOrder(sections)
    return [
        { value: null, label: 'Без раздела' },
        ...[...sections].sort((a, b) => order.get(a.id) - order.get(b.id))
            .map((section) => ({ value: section.id, label: folderPath(sections, section.id).join(' › ') })),
    ]
}

const RELATED_NODES = new Set(['tmsDefects', 'tmsDefect'])

/** Элементы TMS в тексте страницы — для «Связано»: { type, attrs } без повторов, в порядке появления */
export function relatedOf(doc) {
    const found = new Map()
    const visit = (node) => {
        if (RELATED_NODES.has(node.type)) {
            const key = `${node.type}:${JSON.stringify({ ...node.attrs, label: undefined })}`
            if (!found.has(key)) found.set(key, { type: node.type, attrs: node.attrs })
        }
        node.content?.forEach(visit)
    }
    visit(doc)
    return [...found.values()]
}
