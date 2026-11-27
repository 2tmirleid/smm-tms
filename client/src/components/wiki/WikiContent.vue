<template>
  <EditorContent v-if="editor" class="wiki-doc" :editor="editor"/>
</template>

<script>
import {Editor, EditorContent} from "@tiptap/vue-3";
import {wikiContext} from "@/components/wiki/editor/context";
import {wikiExtensions} from "@/components/wiki/editor/extensions";

/**
 * Текст страницы вики только для чтения — тем же редактором и с той же схемой, что при правке.
 * Заголовки и подзаголовки отдаёт событием headings — [{ text, level: 2 | 3 }] для оглавления «На этой странице»
 */
export default {
  name: 'WikiContent',
  components: {EditorContent},
  emits: ['headings'],

  provide() {
    return { wikiContext: wikiContext(this) }
  },

  props: {
    projectKey: { type: String, required: true },
    /** Документ TipTap: { type: 'doc', content: [...] } */
    doc: { type: Object, required: true },
    /** Вложения страницы со ссылками — для картинок в тексте */
    attachments: { type: Array, default: () => [] },
  },

  data() {
    return { editor: null }
  },

  watch: {
    doc(doc) {
      this.editor?.commands.setContent(doc, { emitUpdate: false })
      this.emitHeadings()
    },
  },

  mounted() {
    this.editor = new Editor({ extensions: wikiExtensions(), content: this.doc, editable: false })
    this.emitHeadings()
  },

  beforeUnmount() {
    this.editor?.destroy()
  },

  methods: {
    emitHeadings() {
      const headings = []
      this.editor.state.doc.forEach((node) => {
        const text = node.textContent.trim()
        if (node.type.name === 'heading' && text) headings.push({ text, level: node.attrs.level })
      })
      this.$emit('headings', headings)
    },

    /** Элементы заголовков в том же порядке, что и headings */
    headingElements() {
      return [...(this.editor?.view.dom.querySelectorAll(':scope > h2, :scope > h3') ?? [])].filter((element) => element.textContent.trim())
    },
  },
}
</script>

<style scoped src="./wiki-doc.css"></style>
