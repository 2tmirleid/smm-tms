import { markRaw } from 'vue'
import BugIcon from '@/components/Icons/BugIcon.vue'
import CodeIcon from '@/components/Icons/CodeIcon.vue'
import HeadingIcon from '@/components/Icons/HeadingIcon.vue'
import ImageIcon from '@/components/Icons/ImageIcon.vue'
import InfoIcon from '@/components/Icons/InfoIcon.vue'
import ListIcon from '@/components/Icons/ListIcon.vue'
import OrderedListIcon from '@/components/Icons/OrderedListIcon.vue'
import TableIcon from '@/components/Icons/TableIcon.vue'
import TaskListIcon from '@/components/Icons/TaskListIcon.vue'
import WarningIcon from '@/components/Icons/WarningIcon.vue'

/** Элементы TMS, которые вставляют в текст (макет N3): тулбар «Элемент TMS» и меню по «/» */
export const TMS_ELEMENTS = Object.freeze([
    { type: 'defect', title: 'Дефект', hint: 'карточка со статусом и серьёзностью', icon: markRaw(BugIcon), keywords: 'дефект баг bug' },
    { type: 'defects', title: 'Список дефектов по фильтру', hint: 'открытые или все дефекты проекта', icon: markRaw(BugIcon), keywords: 'дефекты список баги' },
])

export const TABLE_SIZE = Object.freeze({ rows: 3, cols: 3, withHeaderRow: true })

/** Обычные блоки для меню «/»: run(chain) дописывает команду к цепочке после удаления «/запроса» */
export const BLOCK_COMMANDS = Object.freeze([
    { id: 'heading', title: 'Заголовок', icon: markRaw(HeadingIcon), keywords: 'заголовок h2', run: (chain) => chain.setNode('heading', { level: 2 }) },
    { id: 'subheading', title: 'Подзаголовок', icon: markRaw(HeadingIcon), keywords: 'подзаголовок h3', run: (chain) => chain.setNode('heading', { level: 3 }) },
    { id: 'bullets', title: 'Список', icon: markRaw(ListIcon), keywords: 'список маркированный', run: (chain) => chain.toggleBulletList() },
    { id: 'numbers', title: 'Нумерованный список', icon: markRaw(OrderedListIcon), keywords: 'нумерованный список', run: (chain) => chain.toggleOrderedList() },
    { id: 'tasks', title: 'Чек-лист', icon: markRaw(TaskListIcon), keywords: 'чек-лист задачи галочки', run: (chain) => chain.toggleTaskList() },
    { id: 'table', title: 'Таблица', icon: markRaw(TableIcon), keywords: 'таблица', run: (chain) => chain.insertTable(TABLE_SIZE) },
    { id: 'info', title: 'Инфо', icon: markRaw(InfoIcon), keywords: 'инфо выноска заметка', run: (chain) => insertCallout(chain, 'info') },
    { id: 'warning', title: 'Важно', icon: markRaw(WarningIcon), keywords: 'важно предупреждение выноска', run: (chain) => insertCallout(chain, 'warning') },
    { id: 'code', title: 'Код', icon: markRaw(CodeIcon), keywords: 'код code', run: (chain) => chain.toggleCodeBlock() },
    { id: 'image', title: 'Картинка', icon: markRaw(ImageIcon), keywords: 'картинка изображение скриншот', image: true },
])

/** Выноска с пустым абзацем внутри — курсор сразу в тексте */
export function insertCallout(chain, tone) {
    return chain.insertContent({ type: 'callout', attrs: { tone, title: '' }, content: [{ type: 'paragraph' }] })
}

/** Пункты меню «/», подходящие к запросу: по названию и ключевым словам; tms — показывать ли элементы TMS */
export function slashItems(query, { tms = true } = {}) {
    const text = query.trim().toLowerCase()
    const matches = (item) => !text || `${item.title} ${item.keywords}`.toLowerCase().includes(text)
    return [
        ...(tms ? TMS_ELEMENTS : []).filter(matches).map((element) => ({ ...element, group: 'tms', key: `tms-${element.type}` })),
        ...BLOCK_COMMANDS.filter(matches).map((command) => ({ ...command, group: 'blocks', key: command.id })),
    ]
}
