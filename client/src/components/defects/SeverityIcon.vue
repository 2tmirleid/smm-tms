<template>
  <svg class="severity" viewBox="0 0 16 16" role="img" :aria-label="label">
    <title>{{ label }}</title>
    <template v-if="severity === 'blocker'">
      <circle cx="8" cy="8" r="7" fill="var(--run-failed)"/>
      <path d="M4.5 8h7" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
    </template>
    <rect
        v-for="(bar, index) in BARS"
        v-else
        :key="index"
        :x="bar.x"
        :y="bar.y"
        width="2.4"
        :height="15 - bar.y"
        rx="0.8"
        :fill="index < filled ? color : 'var(--severity-empty)'"
    />
  </svg>
</template>

<script>
import {DEFECT_SEVERITIES} from "@/utils/defects";

// Четыре столбика, как уровень сигнала (макет M1)
const BARS = [{ x: 1, y: 11 }, { x: 4.6, y: 8 }, { x: 8.2, y: 5 }, { x: 11.8, y: 2 }]
const FILLED = { critical: 4, high: 3, medium: 2, low: 1 }

/** Серьёзность дефекта: блокер — красный круг, остальные — столбики (критический — красные) */
export default {
  name: 'SeverityIcon',

  props: {
    severity: { type: String, required: true },
  },

  data() {
    return { BARS }
  },

  computed: {
    filled() {
      return FILLED[this.severity] ?? 0
    },

    color() {
      return this.severity === 'critical' ? 'var(--run-failed)' : 'var(--fg-label)'
    },

    label() {
      return DEFECT_SEVERITIES[this.severity]
    },
  },
}
</script>

<style scoped>
.severity {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
}
</style>
