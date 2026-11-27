import { mergeAttributes, Node, VueNodeViewRenderer } from '@tiptap/vue-3'
import CalloutView from '@/components/wiki/editor/views/CalloutView.vue'

export const CALLOUT_TONES = Object.freeze({ info: 'Инфо', warning: 'Важно' })

/**
 * Выноска «Инфо» или «Важно» (макеты N2/N3): цветная рамка слева, иконка, заголовок и текст.
 * Заголовок — атрибут title, текст — обычные абзацы внутри. Показывает CalloutView, renderHTML — для копирования
 */
export const Callout = Node.create({
    name: 'callout',
    group: 'block',
    content: 'paragraph+',
    defining: true,

    addAttributes() {
        return {
            tone: { default: 'info', parseHTML: (element) => element.getAttribute('data-tone') ?? 'info' },
            title: { default: '', parseHTML: (element) => element.getAttribute('data-title') ?? '' },
        }
    },

    parseHTML() {
        return [{ tag: 'aside[data-callout]' }]
    },

    renderHTML({ node, HTMLAttributes }) {
        const { tone, title } = node.attrs
        return ['aside', mergeAttributes(HTMLAttributes, { 'data-callout': '', 'data-tone': tone, 'data-title': title, class: `callout callout--${tone}` }),
            ['div', { class: 'callout__body' },
                ...(title ? [['div', { class: 'callout__title' }, title]] : []),
                ['div', { class: 'callout__text' }, 0]]]
    },

    addNodeView() {
        return VueNodeViewRenderer(CalloutView)
    },
})
