<template>
  <NodeViewWrapper class="wiki-image" :class="{ 'wiki-image--selected': selected }" contenteditable="false" data-drag-handle>
    <img v-if="src" class="wiki-image__img" :src="src" :alt="node.attrs.alt">
    <p v-else class="wiki-image__missing">Картинку удалили из вложений</p>
  </NodeViewWrapper>
</template>

<script>
import {NodeViewWrapper, nodeViewProps} from "@tiptap/vue-3";

/** Картинка из вложений страницы: в документе — id вложения, ссылку на файл даёт страница */
export default {
  name: 'WikiImageView',
  components: {NodeViewWrapper},
  inject: ['wikiContext'],
  props: nodeViewProps,

  computed: {
    src() {
      return this.wikiContext.attachmentUrl(this.node.attrs.attachmentId)
    },
  },
}
</script>

<style scoped>
.wiki-image {
  display: flex;
}

.wiki-image__img {
  max-width: 100%;
  border: 1px solid var(--border-faint);
  border-radius: var(--r-md);
}

.wiki-image--selected .wiki-image__img {
  box-shadow: 0 0 0 2px var(--brand-line);
}

.wiki-image__missing {
  margin: 0;
  padding: 12px 14px;
  border: 1px dashed var(--border-dashed);
  border-radius: var(--r-md);
  font-size: var(--text-xs);
  color: var(--fg-muted);
}
</style>
