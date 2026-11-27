<template>
  <NodeViewWrapper as="aside" class="callout" :class="`callout--${node.attrs.tone}`">
    <div class="callout__body">
      <div v-if="editor.isEditable" class="callout__edit" contenteditable="false">
        <input
            class="callout__title callout__title-input"
            :value="node.attrs.title"
            placeholder="Заголовок — можно оставить пустым"
            maxlength="200"
            @input="updateAttributes({ title: $event.target.value })"
        >
        <button class="callout__tone" type="button" :title="`Сделать «${otherTone.label}»`" @click="updateAttributes({ tone: otherTone.value })">
          {{ toneLabel }}
        </button>
      </div>
      <div v-else-if="node.attrs.title" class="callout__title">{{ node.attrs.title }}</div>
      <NodeViewContent class="callout__text"/>
    </div>
  </NodeViewWrapper>
</template>

<script>
import {NodeViewContent, NodeViewWrapper, nodeViewProps} from "@tiptap/vue-3";
import {CALLOUT_TONES} from "@/components/wiki/editor/callout";

/** Выноска «Инфо» / «Важно»: при правке заголовок — поле, тон переключается кнопкой; стили — в wiki-doc.css */
export default {
  name: 'CalloutView',
  components: {NodeViewContent, NodeViewWrapper},
  props: nodeViewProps,

  computed: {
    toneLabel() {
      return CALLOUT_TONES[this.node.attrs.tone]
    },

    otherTone() {
      const value = this.node.attrs.tone === 'info' ? 'warning' : 'info'
      return { value, label: CALLOUT_TONES[value] }
    },
  },
}
</script>

<style scoped>
.callout__edit {
  display: flex;
  align-items: center;
  gap: 8px;
}

.callout__title-input {
  flex: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  outline: none;
}

.callout__title-input::placeholder {
  font-weight: 400;
  color: var(--fg-icon);
}

.callout__tone {
  flex-shrink: 0;
  height: 22px;
  padding: 0 8px;
  border: 1px solid currentColor;
  border-radius: 11px;
  background: none;
  font: inherit;
  font-size: 11.5px;
  font-weight: 500;
  color: inherit;
  opacity: .7;
  cursor: pointer;
}

.callout__tone:hover {
  opacity: 1;
}
</style>
