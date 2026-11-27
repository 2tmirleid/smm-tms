<template>
  <div class="chips">
    <button
        v-for="chip in chips"
        :key="chip.id"
        class="chip-filter"
        :class="{ 'chip-filter--active': modelValue === chip.id }"
        type="button"
        @click="$emit('update:modelValue', chip.id)"
    >
      {{ chip.label }}<span class="chip-filter__count">{{ chip.count }}</span>
    </button>
  </div>
</template>

<script>
/** Быстрые фильтры-чипы со счётчиками: «Все 176 · Мои 31 · Упали 8» (макеты K2, L2). chips: [{ id, label, count }] */
export default {
  name: 'FilterChips',
  emits: ['update:modelValue'],

  props: {
    chips: { type: Array, required: true },
    modelValue: { type: String, required: true },
  },
}
</script>

<style scoped>
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip-filter {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 10px;
  border: 0;
  border-radius: 13px;
  background: var(--bg);
  box-shadow: inset 0 0 0 1px var(--border);
  color: var(--fg-label);
  font: inherit;
  font-size: 12.5px;
  white-space: nowrap;
  cursor: pointer;
}

.chip-filter--active {
  background: var(--brand-soft);
  box-shadow: none;
  color: var(--brand-fill);
  font-weight: 500;
}

.chip-filter__count {
  font-size: 11.5px;
  opacity: .75;
}
</style>
