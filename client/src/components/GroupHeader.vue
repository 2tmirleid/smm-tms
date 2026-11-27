<template>
  <button class="group" type="button" :aria-expanded="open" @click="$emit('toggle')">
    <ChevronDownIcon v-if="open"/><ChevronRightIcon v-else/>
    <span class="group__dot" :style="{ background: color }"></span>
    {{ title }}<span class="group__count">{{ count }}</span>
  </button>
</template>

<script>
import ChevronDownIcon from "@/components/Icons/ChevronDownIcon.vue";
import ChevronRightIcon from "@/components/Icons/ChevronRightIcon.vue";

/** Сворачиваемая группа строк таблицы: «● Идут сейчас 3» (макеты K1, L1); color — цвет точки */
export default {
  name: 'GroupHeader',
  components: {ChevronDownIcon, ChevronRightIcon},
  emits: ['toggle'],

  props: {
    title: { type: String, required: true },
    count: { type: Number, required: true },
    open: { type: Boolean, default: true },
    color: { type: String, default: 'var(--fg-icon)' },
  },
}
</script>

<style scoped>
.group {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  height: 36px;
  padding: 0 20px;
  border: 0;
  border-bottom: 1px solid var(--border-soft);
  background: var(--bg-head);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--fg-label);
  cursor: pointer;
}

.group svg {
  width: 14px;
  height: 14px;
  color: var(--fg-icon);
}

.group__dot {
  width: 7px;
  height: 7px;
  border-radius: var(--r-pill);
}

.group__count {
  font-weight: 400;
  color: var(--fg-icon);
}
</style>
