<template>
  <nav class="tabs" role="tablist">
    <button
        v-for="tab in tabs"
        :key="tab.id"
        class="tab"
        :class="{ 'tab--active': modelValue === tab.id }"
        type="button"
        role="tab"
        :aria-selected="modelValue === tab.id"
        @click="$emit('update:modelValue', tab.id)"
    >
      {{ tab.label }}<span v-if="tab.count !== undefined" class="tab__count">{{ tab.count }}</span>
    </button>
  </nav>
</template>

<script>
/** Вкладки со счётчиками под заголовком страницы: «Все 27 · Мои 9» (макеты K1, L1). tabs: [{ id, label, count }] */
export default {
  name: 'PageTabs',
  emits: ['update:modelValue'],

  props: {
    tabs: { type: Array, required: true },
    modelValue: { type: String, required: true },
  },
}
</script>

<style scoped>
.tabs {
  display: flex;
  gap: 26px;
  border-bottom: 1px solid var(--border);
}

.tab {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 7px;
  height: 42px;
  padding: 0;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  font: inherit;
  font-size: var(--text-sm);
  color: var(--fg-secondary);
  cursor: pointer;
}

.tab--active {
  border-bottom-color: var(--brand-fill);
  font-weight: 500;
  color: var(--fg);
}

.tab__count {
  padding: 1px 7px;
  border-radius: 9px;
  background: var(--bg-selected);
  font-size: 12px;
  font-weight: 400;
  color: var(--fg-secondary);
}

.tab--active .tab__count {
  background: var(--brand-soft);
  color: var(--brand-fill);
}
</style>
