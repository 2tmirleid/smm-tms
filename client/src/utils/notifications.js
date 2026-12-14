import { markRaw } from 'vue'
import { PROJECT_ROLES } from '@/utils/consts'
import { taskCode } from "@/utils/tasks"
import { DEFECT_STATUSES, defectCode } from '@/utils/defects'
import { plural, shortName } from '@/utils/user'
import { dayMonthShort } from '@/utils/date'
import BookIcon from '@/components/Icons/BookIcon.vue'
import BugIcon from '@/components/Icons/BugIcon.vue'
import MessageIcon from '@/components/Icons/MessageIcon.vue'
import UsersIcon from '@/components/Icons/UsersIcon.vue'

/** Вкладки списка, как в макете P1; count — какой счётчик сводки показывать рядом */
export const NOTIFICATION_FILTERS = Object.freeze([
    { key: 'unread', label: 'Непрочитанные', count: 'unread' },
    { key: 'all', label: 'Все' },
    { key: 'mentions', label: 'Упоминания', count: 'mentions' },
    { key: 'direct', label: 'Мне', count: 'direct' },
])

const SECTIONS = { task: 'Задачи', defect: 'Дефекты', wiki_page: 'Вики', project: 'Проект' }

// Значок типа: цвета — как в макете P1 (красный — дефекты и падения, синий — обсуждение, охра — вики)
const TONES = {
    defect: { icon: markRaw(BugIcon), tone: 'red' },
    comment: { icon: markRaw(MessageIcon), tone: 'brand' },
    wiki: { icon: markRaw(BookIcon), tone: 'ochre' },
    project: { icon: markRaw(UsersIcon), tone: 'brand' },
}

const KIND_OF_TYPE = {
    task_comment: 'comment',
    defect_created: 'defect', defect_status: 'defect', defect_comment: 'comment',
    wiki_comment: 'comment', wiki_outdated: 'wiki', wiki_review_due: 'wiki', wiki_edited: 'wiki',
    mention: 'comment', project_added: 'project', project_role: 'project',
}

const text = (value) => ({ kind: 'text', value })
const bold = (value) => ({ kind: 'bold', value })
const code = (value) => ({ kind: 'code', value })

/** `BILL-1042` Название, `BUG-12` Название или «Страница» — о чём уведомление */
function subjectParts(notice) {
    const { data } = notice
    if (notice.subjectKind === 'task') return [code(taskCode(notice.project.key, data.number)), text(` ${data.title}`)]
    if (notice.subjectKind === 'defect') return [code(defectCode(data.number)), text(` ${data.title}`)]
    if (notice.subjectKind === 'wiki_page') return [text('странице '), bold(`«${data.title}»`)]
    return []
}


// Тексты — без «сменил/сменила»: род по имени не угадываем (как в истории дефекта)
const MESSAGES = {
    defect_created: (notice) => [text('новый дефект '), ...subjectParts(notice)],
    defect_status: (notice) => [text('статус '), code(defectCode(notice.data.number)), text(` — «${DEFECT_STATUSES[notice.data.to] ?? notice.data.to}»`)],
    task_comment: (notice) => [text('комментарий к задаче '), ...subjectParts(notice)],
    defect_comment: (notice) => [text('комментарий к '), ...subjectParts(notice)],
    wiki_comment: (notice) => [text('комментарий к '), ...subjectParts(notice)],
    mention: (notice) => [text('упоминание вас в '), ...subjectParts(notice)],
    wiki_outdated: ({ data }) => [text('страница '), bold(`«${data.title}»`), text(' отмечена устаревшей')],
    wiki_review_due: ({ data }) => [text('Страницу вики '), bold(`«${data.title}»`), text(' пора проверить — вы владелец')],
    wiki_edited: ({ data }) => [text(`новая версия ${data.version} страницы `), bold(`«${data.title}»`)],
    project_added: ({ data, project }) => [text('вас добавили в проект '), bold(project.name), text(` — роль «${PROJECT_ROLES[data.role]}»`)],
    project_role: ({ data, project }) => [text('ваша роль в проекте '), bold(project.name), text(` — «${PROJECT_ROLES[data.role]}»`)],
}

// Эти тексты — целое предложение: имя автора перед ними не ставим, даже если он есть
const STANDALONE = new Set(['wiki_review_due'])

/**
 * Уведомление для списка: части текста (обычный, жирный, код), цитата, подпись снизу, значок и куда вести.
 * «Мария П. — комментарий к BILL-1101 Перерасчёт пени», «Дефекты · 10 мин назад»
 */
export function describeNotification(notice) {
    const parts = (MESSAGES[notice.type] ?? (() => [text('Событие в проекте')]))(notice)
    const withActor = notice.actor && !STANDALONE.has(notice.type)
    const meta = [SECTIONS[notice.subjectKind] ?? 'TMS']
    return {
        parts: withActor ? [bold(shortName(notice.actor)), text(' — '), ...parts] : capitalize(parts),
        quote: notice.data.excerpt ?? (notice.type === 'wiki_outdated' ? notice.data.reason : null)
            ?? (notice.type === 'wiki_edited' ? notice.data.changeNote : null) ?? null,
        meta,
        ...TONES[KIND_OF_TYPE[notice.type] ?? 'project'],
        route: routeOf(notice),
    }
}

function capitalize(parts) {
    const [first, ...rest] = parts
    if (!first || first.kind !== 'text') return parts
    return [text(first.value.charAt(0).toUpperCase() + first.value.slice(1)), ...rest]
}

/** Куда ведёт уведомление */
export function routeOf({ subjectKind, data, project }) {
    const key = project.key
    if (subjectKind === 'task') return { name: 'tasks', params: { key, task: data.number } }
    if (subjectKind === 'defect') return { name: 'defect', params: { key, number: data.number } }
    if (subjectKind === 'wiki_page') return { name: 'wiki-page', params: { key, page: data.pageId } }
    return { name: 'wiki', params: { key } }
}

/** «Отписаться от дефекта» и т. п. — пункт меню уведомления */
export const UNWATCH_LABELS = Object.freeze({
    task: 'Отписаться от задачи',
    defect: 'Отписаться от дефекта',
    wiki_page: 'Отписаться от страницы',
})

/** Группы списка по дням: «Сегодня», «Вчера», «12 сент.» */
export function groupByDay(notices) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const groups = []
    for (const notice of notices) {
        const date = new Date(notice.createdAt)
        const days = Math.round((today - new Date(date.getFullYear(), date.getMonth(), date.getDate())) / 86_400_000)
        const label = days <= 0 ? 'Сегодня' : days === 1 ? 'Вчера' : dayMonthShort(date)
        const last = groups.at(-1)
        if (last?.label === label) last.items.push(notice)
        else groups.push({ label, items: [notice] })
    }
    return groups
}

export const watchersLabel = (count) => `${count} ${plural(count, ['человек', 'человека', 'человек'])}`
