import StarterKit from '@tiptap/starter-kit'
import { TableKit } from '@tiptap/extension-table'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { Placeholder } from '@tiptap/extensions'
import { Callout } from '@/components/wiki/editor/callout'
import { TMS_NODES, WikiImage } from '@/components/wiki/editor/nodes'
import { SlashCommand } from '@/components/wiki/editor/slashCommand'

/**
 * Схема документа вики — одна для чтения и правки, чтобы страница выглядела одинаково.
 * onSlashSelect — только при правке: что делать с пунктом меню «/» (см. SlashCommand);
 * tmsElements — можно ли вставлять элементы TMS («Участнику» нельзя: их выбирают в закрытых ему разделах)
 */
export function wikiExtensions({ editable = false, onSlashSelect = null, tmsElements = true, openLinks = !editable } = {}) {
    return [
        StarterKit.configure({
            heading: { levels: [2, 3] },
            link: { openOnClick: openLinks, autolink: true, HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' } },
        }),
        TableKit.configure({ table: { resizable: false } }),
        TaskList,
        TaskItem.configure({ nested: true }),
        Callout,
        WikiImage,
        ...TMS_NODES,
        ...(editable ? [
            Placeholder.configure({ placeholder: `Напишите текст или нажмите «/», чтобы вставить блок${tmsElements ? ' или элемент TMS' : ''}` }),
            SlashCommand.configure({ onSelect: onSlashSelect, tmsElements: () => tmsElements }),
        ] : []),
    ]
}
