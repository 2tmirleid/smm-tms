import type {WikiDoc, WikiPageEntity} from "../entities/wiki.page.entity.js";

export const EMPTY_DOC: WikiDoc = {type: 'doc'};

/** Через сколько месяцев перепроверять актуальность; null — не перепроверять */
export const REVIEW_INTERVALS = [1, 3, 6, 12] as const;

export enum WikiPageStatus {
    Draft = 'draft',
    Actual = 'actual',
    /** Срок перепроверки прошёл */
    Review = 'review',
    /** Кто-то отметил, что страница врёт */
    Outdated = 'outdated',
}

const EXCERPT_MAX = 200;

interface DocNode {
    type?: string;
    text?: string;
    content?: DocNode[];
}

/** Текст документа без разметки: каждый абзац, заголовок, ячейка — с новой строки. Для поиска и превью */
export function textOf(doc: WikiDoc): string {
    const blocks: string[] = [];
    const visit = (node: DocNode) => {
        const children = node.content ?? [];
        // Узел с текстом среди детей — абзац, заголовок, ячейка: его строчные дети и есть строка
        if (children.some((child) => child.text !== undefined)) blocks.push(children.map((child) => child.text ?? ' ').join(''));
        else children.forEach(visit);
    };
    visit(doc as DocNode);
    return blocks.map((block) => block.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}

export function excerptOf(text: string): string {
    const flat = text.replace(/\s+/g, ' ').trim();
    return flat.length > EXCERPT_MAX ? `${flat.slice(0, EXCERPT_MAX - 1).trimEnd()}…` : flat;
}

/** До какого дня страница считается проверенной; null — не перепроверяют или ещё не опубликована */
export function reviewDueAt(page: WikiPageEntity): Date | null {
    const from = page.reviewedAt ?? page.publishedAt;
    if (!page.reviewIntervalMonths || !from) return null;
    const due = new Date(from);
    due.setMonth(due.getMonth() + page.reviewIntervalMonths);
    return due;
}

export function statusOf(page: WikiPageEntity, now = new Date()): WikiPageStatus {
    if (!page.publishedAt) return WikiPageStatus.Draft;
    if (page.outdatedAt) return WikiPageStatus.Outdated;
    const due = reviewDueAt(page);
    return due && due <= now ? WikiPageStatus.Review : WikiPageStatus.Actual;
}

interface LinkedNode {
    marks?: {type?: string; attrs?: {href?: unknown}}[];
    content?: LinkedNode[];
}

/** id страниц вики этого проекта, на которые ведут ссылки в тексте (…/projects/BILL/wiki/57), без самой страницы */
export function linkedPageIdsOf(doc: WikiDoc, projectKey: string, selfId: number): number[] {
    const pattern = new RegExp(`/projects/${projectKey}/wiki/(\\d+)(?:[/?#]|$)`, 'i');
    const ids = new Set<number>();
    const visit = (node: LinkedNode) => {
        for (const mark of node.marks ?? []) {
            const match = mark.type === 'link' && typeof mark.attrs?.href === 'string' ? pattern.exec(mark.attrs.href) : null;
            if (match) ids.add(Number(match[1]));
        }
        node.content?.forEach(visit);
    };
    visit(doc as LinkedNode);
    ids.delete(selfId);
    return [...ids];
}

interface ImageNode {
    type?: string;
    attrs?: {attachmentId?: unknown};
    content?: ImageNode[];
}

/** id вложений, которые показаны в тексте картинками */
export function imageIdsOf(doc: WikiDoc): number[] {
    const ids = new Set<number>();
    const visit = (node: ImageNode) => {
        if (node.type === 'wikiImage' && typeof node.attrs?.attachmentId === 'number') ids.add(node.attrs.attachmentId);
        node.content?.forEach(visit);
    };
    visit(doc as ImageNode);
    return [...ids];
}

/** Тот же документ, но картинки ссылаются на копии вложений: ids — старый id → новый */
export function withImages(doc: WikiDoc, ids: Map<number, number>): WikiDoc {
    const visit = (node: ImageNode): ImageNode => {
        const copy = {...node};
        if (node.type === 'wikiImage' && typeof node.attrs?.attachmentId === 'number') {
            copy.attrs = {...node.attrs, attachmentId: ids.get(node.attrs.attachmentId) ?? null};
        }
        if (node.content) copy.content = node.content.map(visit);
        return copy;
    };
    return visit(doc as ImageNode) as WikiDoc;
}

const REMOVED_BLOCKS = new Set(['tmsScenarios', 'tmsRun', 'tmsPlan']);

/** Сохраняет подписи старых вставок как текст, чтобы документ открывался в новой схеме редактора. */
export function withoutRemovedEmbeds<T>(doc: T): T {
    const visit = (value: unknown): unknown => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
        const node = value as {type?: string; attrs?: Record<string, unknown>; content?: unknown[]};
        const label = typeof node.attrs?.label === 'string' ? node.attrs.label : '';
        if (node.type === 'tmsScenario') return {type: 'text', text: label || 'Сценарий'};
        if (node.type && REMOVED_BLOCKS.has(node.type)) {
            return {type: 'paragraph', content: [{type: 'text', text: label || 'Удалённый элемент TMS'}]};
        }
        if (node.type === 'tmsDefects' && node.attrs && typeof node.attrs === 'object' && 'folderId' in node.attrs) {
            return {...node, attrs: {status: node.attrs.status}};
        }
        return Array.isArray(node.content) ? {...node, content: node.content.map(visit)} : node;
    };
    return visit(doc) as T;
}
