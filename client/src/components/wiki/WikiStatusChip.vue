<template>
  <span class="wiki-status" :class="[`wiki-status--${status}`, { 'wiki-status--sm': small }]">{{ label }}</span>
</template>

<script>
import {WIKI_STATUSES} from "@/utils/wiki";

/** Актуальность страницы: «Актуально», «Пора проверить», «Устарело», «Черновик» (макеты N1/N2) */
export default {
  name: 'WikiStatusChip',

  props: {
    status: { type: String, required: true },
    /** 20px — в карточках главной; по умолчанию 22px, как в шапке страницы */
    small: { type: Boolean, default: false },
  },

  computed: {
    label() {
      return WIKI_STATUSES[this.status]
    },
  },
}
</script>

<style scoped>
.wiki-status {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 9px;
  border-radius: 11px;
  font-size: 12px;
  white-space: nowrap;
}

.wiki-status--sm {
  height: 20px;
  border-radius: 10px;
  font-size: 11.5px;
}

.wiki-status--actual { background: var(--st-active-bg); color: var(--st-active-fg); }
.wiki-status--review { background: var(--run-blocked-chip); color: var(--run-blocked-fg); }
.wiki-status--outdated { background: var(--run-failed-chip); color: var(--run-failed-fg); }
.wiki-status--draft { background: var(--bg-selected); color: var(--fg-secondary); }
</style>
