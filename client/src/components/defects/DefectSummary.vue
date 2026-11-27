<template>
  <div class="summary">
    <header class="summary__head">
      <span class="summary__titles">
        <h2 class="summary__title">Сводка по дефектам</h2>
        <span class="summary__subtitle">Выберите дефект слева, чтобы открыть. Здесь — состояние проекта «{{ projectName }}» на сегодня.</span>
      </span>
      <DropdownMenu v-if="builds.length" align="right">
        <template #trigger="{ toggle }">
          <button class="select-btn select-btn--sm" :class="{ 'select-btn--on': build }" type="button" @click="toggle">
            Сборка: {{ build ?? 'все' }}<ChevronDownIcon/>
          </button>
        </template>
        <button class="dropdown__item" type="button" @click="build = null">Все сборки</button>
        <div class="dropdown__divider"></div>
        <button v-for="value in builds" :key="value" class="dropdown__item summary__build" type="button" @click="build = value">{{ value }}</button>
      </DropdownMenu>
    </header>

    <p v-if="!defects.length" class="summary__empty">Дефектов пока нет. Чтобы добавить запись, нажмите «Новый дефект».</p>

    <template v-else>
      <div class="stats">
        <div v-for="stat in stats" :key="stat.label" class="stat">
          <span class="stat__value" :class="{ 'stat__value--alarm': stat.alarm && stat.value }">{{ stat.value }}</span>
          <span class="stat__label">{{ stat.label }}</span>
          <span class="stat__note">{{ stat.note }}</span>
        </div>
      </div>

      <div class="cards">
        <section class="card">
          <div class="card__head"><span class="card__title">По статусу</span><span class="card__note">открытые</span></div>
          <div v-for="row in byStatus" :key="row.key" class="bar-row">
            <span class="bar-row__label">{{ row.label }}</span>
            <span class="bar-row__track"><span class="bar-row__fill" :style="{ width: `${row.share}%`, background: row.color }"></span></span>
            <span class="bar-row__count">{{ row.count }}</span>
          </div>
        </section>
        <section class="card">
          <div class="card__head"><span class="card__title">По серьёзности</span><span class="card__note">открытые</span></div>
          <div v-for="row in bySeverity" :key="row.key" class="bar-row">
            <span class="bar-row__label"><SeverityIcon :severity="row.key"/>{{ row.label }}</span>
            <span class="bar-row__track"><span class="bar-row__fill" :style="{ width: `${row.share}%`, background: row.color }"></span></span>
            <span class="bar-row__count">{{ row.count }}</span>
          </div>
        </section>
      </div>

    </template>
  </div>
</template>

<script>
import {DEFECT_SEVERITIES, DEFECT_STATUSES, isOpenDefect, OPEN_DEFECT_STATUSES} from "@/utils/defects";
import DropdownMenu from "@/components/DropdownMenu.vue";
import SeverityIcon from "@/components/defects/SeverityIcon.vue";
import ChevronDownIcon from "@/components/Icons/ChevronDownIcon.vue";

const DAY = 86_400_000
const STATUS_COLORS = {
  new: 'var(--fg-icon)',
  in_progress: 'var(--brand-fill)',
  fixed: 'var(--run-blocked)',
  reopened: 'var(--run-failed)',
}
const SEVERITY_COLORS = {
  blocker: 'var(--run-failed)',
  critical: 'var(--run-failed)',
  high: 'var(--fg-secondary)',
  medium: 'var(--fg-icon)',
  low: 'var(--st-idle-dot)',
}
const FOLDERS_SHOWN = 6

/** Сводка раздела «Дефекты» (макет M1) — считается по списку; сборка сужает всё, что ниже */
export default {
  name: 'DefectSummary',
  components: {DropdownMenu, SeverityIcon, ChevronDownIcon},

  props: {
    defects: { type: Array, required: true },
    projectName: { type: String, required: true },
  },

  data() {
    return { build: null }
  },

  computed: {
    builds() {
      return [...new Set(this.defects.map((defect) => defect.build))].sort().reverse()
    },

    scoped() {
      return this.build ? this.defects.filter((defect) => defect.build === this.build) : this.defects
    },

    open() {
      return this.scoped.filter(isOpenDefect)
    },

    stats() {
      const weekAgo = Date.now() - 7 * DAY
      const fresh = this.scoped.filter((defect) => new Date(defect.createdAt) >= weekAgo).length
      return [
        { label: 'открыто', value: this.open.length, note: `+${fresh} за неделю` },
        {
          label: 'блокер и критический',
          value: this.open.filter((defect) => ['blocker', 'critical'].includes(defect.severity)).length,
          note: 'среди открытых',
          alarm: true,
        },
        { label: 'ждут проверки', value: this.open.filter((defect) => defect.status === 'fixed').length, note: 'исправлены разработкой' },
      ]
    },

    byStatus() {
      return this.rows(OPEN_DEFECT_STATUSES, (status) => ({ label: DEFECT_STATUSES[status], color: STATUS_COLORS[status] }), 'status')
    },

    bySeverity() {
      return this.rows(Object.keys(DEFECT_SEVERITIES), (severity) => ({ label: DEFECT_SEVERITIES[severity], color: SEVERITY_COLORS[severity] }), 'severity')
    },

  },

  methods: {
    // Строки «значение — полоса — число» по открытым; доля — от всех открытых
    rows(keys, describe, field) {
      return keys.map((key) => {
        const count = this.open.filter((defect) => defect[field] === key).length
        return { key, count, share: this.open.length ? (count / this.open.length) * 100 : 0, ...describe(key) }
      })
    },
  },
}
</script>

<style scoped>
/* Размеры и цвета — из макета M1 */
.summary {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
  padding: 32px 36px;
  overflow-y: auto;
  background: var(--bg-muted);
}

.summary__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}

.summary__titles {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.summary__title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -.01em;
}

.summary__subtitle,
.summary__empty {
  font-size: 13.5px;
  color: var(--fg-muted);
}

.summary__empty {
  margin: 0;
}

.summary__build {
  font-family: var(--font-mono);
  font-size: 12.5px;
}

.stats,
.cards {
  display: flex;
  gap: 14px;
}

/* Поровну — только в ряду; «Где находят» под рядами — по высоте содержимого */
.stats > .stat,
.cards > .card {
  flex: 1 1 0;
}

.stat,
.card {
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px 18px;
}

.stat__value {
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -.02em;
  font-variant-numeric: tabular-nums;
}

.stat__value--alarm {
  color: var(--run-failed-fg);
}

.stat__label {
  font-size: 13.5px;
}

.stat__note {
  font-size: 12.5px;
  color: var(--fg-icon);
}

.card {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 18px 20px 22px;
}

.card__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.card__title {
  font-size: 14.5px;
  font-weight: 600;
}

.card__note {
  font-size: 12.5px;
  color: var(--fg-muted);
}

.bar-row {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr) 40px;
  gap: 14px;
  align-items: center;
}

.bar-row__label {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 13.5px;
}

.bar-row__track {
  display: flex;
  height: 8px;
  border-radius: 4px;
  overflow: hidden;
  background: var(--border-faint);
}

.bar-row__fill {
  background: var(--fg-secondary);
}

.bar-row__count {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  text-align: right;
  color: var(--fg-label);
}
</style>
