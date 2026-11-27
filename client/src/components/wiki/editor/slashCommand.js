import { Extension, VueRenderer } from '@tiptap/vue-3'
import Suggestion from '@tiptap/suggestion'
import { slashItems } from '@/components/wiki/editor/commands'
import SlashMenu from '@/components/wiki/editor/SlashMenu.vue'

const GAP = 6

/** Меню под курсором; если снизу не помещается — над строкой */
function place(element, rect) {
    if (!element || !rect) return
    const below = rect.bottom + GAP
    const fitsBelow = below + element.offsetHeight <= window.innerHeight
    element.style.left = `${Math.min(rect.left, window.innerWidth - element.offsetWidth - GAP)}px`
    element.style.top = `${fitsBelow ? below : Math.max(GAP, rect.top - element.offsetHeight - GAP)}px`
}

/**
 * «/» в тексте открывает меню вставки (SlashMenu). onSelect(editor, range, item) решает хозяин редактора:
 * обычный блок вставляется сразу, элемент TMS и картинка — через выбор объекта или файла
 */
export const SlashCommand = Extension.create({
    name: 'slashCommand',

    addOptions() {
        return { onSelect: () => {}, tmsElements: () => true }
    },

    addProseMirrorPlugins() {
        return [Suggestion({
            editor: this.editor,
            char: '/',
            allowSpaces: true,
            items: ({ query }) => slashItems(query, { tms: this.options.tmsElements() }),
            command: ({ editor, range, props }) => this.options.onSelect(editor, range, props),
            render: () => {
                let renderer = null
                return {
                    onStart: (props) => {
                        renderer = new VueRenderer(SlashMenu, { props, editor: props.editor })
                        renderer.element.style.position = 'fixed'
                        renderer.element.style.zIndex = '50'
                        document.body.append(renderer.element)
                        place(renderer.element, props.clientRect?.())
                    },
                    onUpdate: (props) => {
                        renderer.updateProps(props)
                        place(renderer.element, props.clientRect?.())
                    },
                    onKeyDown: ({ event }) => {
                        if (event.key === 'Escape') {
                            renderer.element.remove()
                            return true
                        }
                        return renderer.ref?.onKeyDown(event) ?? false
                    },
                    onExit: () => {
                        renderer.element?.remove()
                        renderer.destroy()
                        renderer = null
                    },
                }
            },
        })]
    },
})
