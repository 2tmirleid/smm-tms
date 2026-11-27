<template>
  <div class="colors" role="radiogroup" aria-label="Цвет плашки">
    <button
        v-for="color in colors"
        :key="color"
        class="colors__item"
        :class="{ 'colors__item--active': color === modelValue }"
        :style="{ background: `var(--project-${color})` }"
        type="button"
        role="radio"
        :aria-checked="color === modelValue"
        :aria-label="color"
        @click="$emit('update:modelValue', color)"
    >
      <CheckSmallIcon v-if="color === modelValue"/>
    </button>
  </div>
</template>

<script>
import {PROJECT_COLORS} from "@/utils/consts";
import CheckSmallIcon from "@/components/Icons/CheckSmallIcon.vue";

export default {
  name: 'ProjectColorPicker',
  components: {CheckSmallIcon},
  emits: ['update:modelValue'],

  props: {
    modelValue: { type: String, required: true },
  },

  data() {
    return { colors: PROJECT_COLORS }
  },
}
</script>

<style scoped>
.colors {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
}

.colors__item {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  color: #FFFFFF;
  cursor: pointer;
}

.colors__item--active {
  box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--fg-icon);
}

.colors__item svg {
  width: 16px;
  height: 16px;
  stroke-width: 2.4;
}
</style>
