<template>
  <NodeViewWrapper class="tms-block" :class="{ 'tms-block--selected': selected }" contenteditable="false" data-drag-handle>
    <div class="tms-block__head">
      <component :is="icon" class="tms-block__icon"/>
      <RouterLink v-if="to" class="tms-block__title" :to="to">{{ title }}</RouterLink>
      <span v-else class="tms-block__title">{{ title }}</span>
      <span v-if="meta" class="tms-block__meta">{{ meta }}</span>
      <span class="tms-block__spacer"></span>
      <span class="tms-block__live" title="Данные обновляются сами — при каждом открытии страницы"><RefreshIcon/>живой блок</span>
    </div>
    <p v-if="error" class="tms-block__message">{{ error }}</p>
    <p v-else-if="loading" class="tms-block__message">Загружаем…</p>
    <template v-else>
      <slot/>
      <p v-if="empty" class="tms-block__message">{{ empty }}</p>
    </template>
    <slot name="footer"/>
  </NodeViewWrapper>
</template>

<script>
import {NodeViewWrapper} from "@tiptap/vue-3";
import RefreshIcon from "@/components/Icons/RefreshIcon.vue";

/** Оболочка «живого блока» TMS в тексте страницы (макет N2): шапка с иконкой и подписью, строки — в слоте */
export default {
  name: 'TmsBlock',
  components: {NodeViewWrapper, RefreshIcon},

  props: {
    icon: { type: Object, required: true },
    title: { type: String, required: true },
    /** Куда ведёт заголовок */
    to: { type: Object, default: null },
    meta: { type: String, default: null },
    loading: { type: Boolean, default: false },
    error: { type: String, default: null },
    /** Текст, когда строк нет */
    empty: { type: String, default: null },
    /** Блок выделен в редакторе */
    selected: { type: Boolean, default: false },
  },
}
</script>

<style scoped>
/* Размеры и цвета — из макета N2 («Что уже покрыто сценариями») */
.tms-block {
  overflow: hidden;
  border: 1px solid var(--wiki-block-line);
  border-radius: 8px;
  background: var(--bg);
  line-height: var(--leading-ui);
}

.tms-block--selected {
  box-shadow: 0 0 0 2px var(--brand-line);
}

.tms-block__head {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 40px;
  padding: 0 14px;
  background: var(--wiki-info-bg);
  font-size: 13px;
}

.tms-block__icon {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  color: var(--brand-fill);
}

.tms-block__title {
  min-width: 0;
  overflow: hidden;
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--fg);
  text-decoration: none;
}

a.tms-block__title:hover {
  color: var(--brand-fill);
}

.tms-block__meta {
  white-space: nowrap;
  color: var(--fg-icon);
}

.tms-block__spacer {
  flex: 1;
}

.tms-block__live {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11.5px;
  white-space: nowrap;
  color: var(--brand-fill);
}

.tms-block__live svg {
  width: 12px;
  height: 12px;
}

.tms-block__message {
  margin: 0;
  padding: 10px 14px;
  border-top: 1px solid var(--border-faint);
  font-size: var(--text-xs);
  color: var(--fg-muted);
}

/* Строки блоков — общие для всех видов */
.tms-block :deep(.tms-row) {
  display: grid;
  grid-template-columns: 18px 84px minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  min-height: 38px;
  padding: 0 14px;
  border-top: 1px solid var(--border-faint);
  font-size: var(--text-xs);
  color: var(--fg);
  text-decoration: none;
}

.tms-block :deep(a.tms-row:hover) {
  background: var(--bg-muted);
}

.tms-block :deep(.tms-row__code) {
  font-family: var(--font-mono);
  font-size: 12.5px;
  color: var(--brand-fill);
}

.tms-block :deep(.tms-row__title) {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.tms-block :deep(.tms-row__note) {
  font-size: 12.5px;
  text-align: right;
  white-space: nowrap;
  color: var(--fg-muted);
}

.tms-block :deep(.tms-block__more) {
  display: flex;
  align-items: center;
  width: 100%;
  height: 34px;
  padding: 0 14px;
  border: 0;
  border-top: 1px solid var(--border-faint);
  background: none;
  font: inherit;
  font-size: 12.5px;
  color: var(--brand-fill);
  cursor: pointer;
}
</style>
