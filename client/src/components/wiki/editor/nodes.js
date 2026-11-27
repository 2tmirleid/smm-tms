import { mergeAttributes, Node, VueNodeViewRenderer } from '@tiptap/vue-3'
import TmsDefectChip from '@/components/wiki/editor/views/TmsDefectChip.vue'
import TmsDefectsBlock from '@/components/wiki/editor/views/TmsDefectsBlock.vue'
import WikiImageView from '@/components/wiki/editor/views/WikiImageView.vue'

/**
 * Неделимый узел документа с Vue-отрисовкой. attrs — атрибуты и их значения по умолчанию; в HTML они лежат
 * в data-атрибутах как JSON (копирование и вставка между страницами), в документе — как есть
 */
function atomNode({ name, inline = false, attrs, view }) {
    const tag = inline ? 'span' : 'div'
    return Node.create({
        name,
        group: inline ? 'inline' : 'block',
        inline,
        atom: true,
        selectable: true,
        draggable: !inline,

        addAttributes() {
            return Object.fromEntries(Object.entries(attrs).map(([attr, fallback]) => [attr, {
                default: fallback,
                parseHTML: (element) => {
                    const raw = element.getAttribute(`data-${attr}`)
                    try {
                        return raw === null ? fallback : JSON.parse(raw)
                    } catch {
                        return fallback
                    }
                },
                renderHTML: (values) => ({ [`data-${attr}`]: JSON.stringify(values[attr]) }),
            }]))
        },

        parseHTML() {
            return [{ tag: `${tag}[data-node="${name}"]` }]
        },

        renderHTML({ HTMLAttributes }) {
            return [tag, mergeAttributes({ 'data-node': name }, HTMLAttributes)]
        },

        addNodeView() {
            return VueNodeViewRenderer(view)
        },
    })
}

// Элементы TMS (макеты N2/N3): данные живые — блок загружает их при показе; label — подпись на момент вставки,
// пригодится, если объект удалили, и для «Связано»
export const TmsDefect = atomNode({ name: 'tmsDefect', inline: true, attrs: { number: null, label: '' }, view: TmsDefectChip })
export const TmsDefects = atomNode({ name: 'tmsDefects', attrs: { status: 'open', label: '' }, view: TmsDefectsBlock })

// Картинка — вложение страницы: в документе только id, ссылку на файл подставляет страница (ссылки живут час)
export const WikiImage = atomNode({ name: 'wikiImage', attrs: { attachmentId: null, alt: '' }, view: WikiImageView })

export const TMS_NODES = [TmsDefect, TmsDefects]
