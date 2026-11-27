<template>
  <NodeViewWrapper as="span" class="tms-chip" :class="{ 'tms-chip--selected': selected }" contenteditable="false">
    <RouterLink v-if="to" class="tms-chip__link" :to="to"><slot/></RouterLink>
    <span v-else class="tms-chip__link"><slot/></span>
  </NodeViewWrapper>
</template>

<script>
import {NodeViewWrapper} from "@tiptap/vue-3";

/** Строчная карточка TMS в тексте (дефект, сценарий): рамка, код моноширинным и статус, как в макете N2 */
export default {
  name: 'TmsChip',
  components: {NodeViewWrapper},

  props: {
    to: { type: Object, default: null },
    selected: { type: Boolean, default: false },
  },
}
</script>

<style scoped>
.tms-chip {
  display: inline-flex;
  vertical-align: 1px;
}

.tms-chip__link {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  padding: 0 8px;
  border: 1px solid var(--border-field);
  border-radius: var(--r-ctrl);
  background: var(--bg);
  font-size: 13px;
  line-height: 1;
  color: var(--fg-label);
  text-decoration: none;
  white-space: nowrap;
}

a.tms-chip__link:hover {
  border-color: var(--brand-line);
  color: var(--fg-label);
}

.tms-chip--selected .tms-chip__link {
  box-shadow: 0 0 0 2px var(--brand-line);
}

.tms-chip :deep(.tms-chip__code) {
  font-family: var(--font-mono);
  font-size: 12.5px;
  color: var(--brand-fill);
}

.tms-chip :deep(svg) {
  flex-shrink: 0;
  width: 13px;
  height: 13px;
}
</style>
