<template>
  <span class="defect-status" :class="`defect-status--${status}`">{{ full ? statuses[status] : short[status] }}</span>
</template>

<script>
import {DEFECT_STATUS_SHORT, DEFECT_STATUSES} from "@/utils/defects";

/** Статус дефекта чипом (макет M1); full — «Исправлен, ждёт проверки» вместо «Ждёт проверки» */
export default {
  name: 'DefectStatusChip',

  props: {
    status: { type: String, required: true },
    full: { type: Boolean, default: false },
  },

  data() {
    return { statuses: DEFECT_STATUSES, short: DEFECT_STATUS_SHORT }
  },
}
</script>

<style scoped>
.defect-status {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 9px;
  border: 1px solid transparent;
  border-radius: 10px;
  font-size: 11.5px;
  white-space: nowrap;
}

.defect-status--new { border-color: var(--run-step-border); background: var(--bg); color: var(--fg-label); }
.defect-status--in_progress { background: var(--brand-soft); color: var(--brand-fill); }
.defect-status--fixed { background: var(--run-blocked-chip); color: var(--run-blocked-fg); }
.defect-status--reopened { background: var(--run-failed-chip); color: var(--run-failed-fg); }
.defect-status--closed { background: var(--st-active-bg); color: var(--run-passed-fg); }
.defect-status--rejected { background: var(--bg-code); color: var(--fg-muted); }
</style>
