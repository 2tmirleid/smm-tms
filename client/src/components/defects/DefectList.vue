<template>
  <section class="list">
    <div class="list__head">
      <div class="list__title-row">
        <h1 class="list__title">Дефекты</h1>
        <button v-if="canEdit" class="btn-primary list__new" type="button" @click="$emit('create')"><PlusIcon/>Новый дефект</button>
      </div>

      <div class="list__tools">
        <SearchInput v-model="search" class="list__search" placeholder="ID, название"/>
        <DropdownMenu align="right">
          <template #trigger="{ toggle, open }">
            <button class="tool-btn" :class="{ 'tool-btn--on': open || severity }" type="button" title="Серьёзность" aria-label="Фильтр по серьёзности" @click="toggle">
              <FilterIcon/>
            </button>
          </template>
          <div class="dropdown__label">Серьёзность</div>
          <button class="dropdown__item" type="button" @click="severity = null">
            <CheckSmallIcon :style="{ visibility: severity ? 'hidden' : 'visible' }"/>Любая
          </button>
          <button v-for="(label, value) in severities" :key="value" class="dropdown__item" type="button" @click="severity = value">
            <CheckSmallIcon :style="{ visibility: severity === value ? 'visible' : 'hidden' }"/><SeverityIcon :severity="value"/>{{ label }}
          </button>
        </DropdownMenu>
        <DropdownMenu align="right">
          <template #trigger="{ toggle, open }">
            <button class="tool-btn" :class="{ 'tool-btn--on': open }" type="button" title="Сортировка" aria-label="Сортировка" @click="toggle"><SortIcon/></button>
          </template>
          <button v-for="(label, mode) in sorts" :key="mode" class="dropdown__item" type="button" @click="sort = mode">
            <CheckSmallIcon :style="{ visibility: sort === mode ? 'visible' : 'hidden' }"/>{{ label }}
          </button>
        </DropdownMenu>
      </div>

      <FilterChips v-model="chip" :chips="chips"/>
    </div>

    <div class="list__body scroll-auto">
      <template v-for="group in groups" :key="group.id">
        <div class="group">{{ group.title }}<span class="group__count">{{ group.defects.length }}</span></div>
        <RouterLink
            v-for="defect in group.defects"
            :key="defect.number"
            class="defect-row"
            :class="{ 'defect-row--selected': defect.number === selectedNumber }"
            :to="{ name: 'defect', params: { key: projectKey, number: defect.number } }"
        >
          <span class="defect-row__main">
            <SeverityIcon class="defect-row__severity" :severity="defect.severity"/>
            <span class="defect-row__title">{{ defect.title }}</span>
          </span>
          <span class="defect-row__meta">
            <span class="defect-row__code">{{ defectCode(defect.number) }}</span>
            <DefectStatusChip :status="defect.status"/>
            <span class="defect-row__spacer"></span>
            <span class="defect-row__when">{{ updatedWhen(defect) }}</span>
            <UserAvatar v-if="defect.createdBy" :user="defect.createdBy" :size="20"/>
          </span>
        </RouterLink>
      </template>
      <p v-if="!groups.length" class="list__empty">{{ emptyText }}</p>
    </div>
  </section>
</template>

<script>
import {defectCode, DEFECT_SEVERITIES, isOpenDefect, SEVERITY_RANK} from "@/utils/defects";
import {timeAgo} from "@/utils/date";
import SearchInput from "@/components/SearchInput.vue";
import FilterChips from "@/components/FilterChips.vue";
import DropdownMenu from "@/components/DropdownMenu.vue";
import UserAvatar from "@/components/UserAvatar.vue";
import SeverityIcon from "@/components/defects/SeverityIcon.vue";
import DefectStatusChip from "@/components/defects/DefectStatusChip.vue";
import PlusIcon from "@/components/Icons/PlusIcon.vue";
import FilterIcon from "@/components/Icons/FilterIcon.vue";
import SortIcon from "@/components/Icons/SortIcon.vue";
import CheckSmallIcon from "@/components/Icons/CheckSmallIcon.vue";

// Быстрые фильтры (макет M1); «Мои» — заведённые мной и ещё открытые
const CHIPS = [
  { id: 'open', label: 'Открытые', test: (defect) => isOpenDefect(defect) },
  { id: 'mine', label: 'Мои', test: (defect, userId) => isOpenDefect(defect) && defect.createdBy?.id === userId },
  { id: 'fixed', label: 'Ждут проверки', test: (defect) => defect.status === 'fixed' },
  { id: 'all', label: 'Все', test: () => true },
]

const SORTS = { updated: 'По изменению', created: 'По дате заведения', severity: 'По серьёзности' }
const SORTERS = {
  updated: (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt),
  created: (a, b) => b.number - a.number,
  severity: (a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || b.number - a.number,
}

/** Левая панель раздела «Дефекты» (макет M1): поиск, фильтры и список — открытые сверху, закрытые и отклонённые ниже */
export default {
  name: 'DefectList',
  components: {
    SearchInput, FilterChips, DropdownMenu, UserAvatar, SeverityIcon, DefectStatusChip, PlusIcon, FilterIcon,
    SortIcon, CheckSmallIcon,
  },
  emits: ['create'],

  props: {
    projectKey: { type: String, required: true },
    defects: { type: Array, required: true },
    selectedNumber: { type: Number, default: null },
    userId: { type: Number, required: true },
    canEdit: { type: Boolean, default: false },
  },

  data() {
    return { search: '', chip: 'open', severity: null, sort: 'updated', severities: DEFECT_SEVERITIES, sorts: SORTS }
  },

  computed: {
    chips() {
      return CHIPS.map(({ id, label, test }) => ({ id, label, count: this.defects.filter((defect) => test(defect, this.userId)).length }))
    },

    visible() {
      const { test } = CHIPS.find((chip) => chip.id === this.chip)
      const search = this.search.trim().toLowerCase()
      return this.defects
          .filter((defect) => test(defect, this.userId))
          .filter((defect) => !this.severity || defect.severity === this.severity)
          .filter((defect) => !search || defect.title.toLowerCase().includes(search)
              || defectCode(defect.number).toLowerCase().includes(search) || String(defect.number) === search)
          .sort(SORTERS[this.sort])
    },

    groups() {
      return [
        { id: 'open', title: 'Открытые', defects: this.visible.filter(isOpenDefect) },
        { id: 'closed', title: 'Закрытые и отклонённые', defects: this.visible.filter((defect) => !isOpenDefect(defect)) },
      ].filter((group) => group.defects.length)
    },

    emptyText() {
      if (this.search || this.severity) return 'Ничего не нашли'
      if (!this.defects.length) return this.canEdit ? 'Дефектов пока нет — заведите первый' : 'Дефектов пока нет'
      return 'Здесь пусто'
    },
  },

  methods: {
    defectCode,

    updatedWhen(defect) {
      return timeAgo(defect.updatedAt)
    },
  },
}
</script>

<style scoped>
/* Размеры и цвета — из макета M1 */
.list {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: 500px;
  min-height: 0;
  border-right: 1px solid var(--border);
}

.list__head {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px 20px 14px;
  border-bottom: 1px solid var(--border-soft);
}

.list__title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  /* Высота кнопки «Новый дефект» — и без неё, у тех, кто только смотрит */
  min-height: 34px;
}

.list__title {
  flex: 1;
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -.01em;
}

.list__new {
  height: 34px;
  padding: 0 14px;
  font-size: 13.5px;
}

.list__tools {
  display: flex;
  gap: 8px;
}

.list__search {
  flex: 1;
}

.list__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.list__empty {
  margin: 0;
  padding: 16px 20px;
  font-size: var(--text-sm);
  color: var(--fg-muted);
}

.group {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 30px;
  padding: 0 20px;
  border-bottom: 1px solid var(--border-faint);
  background: var(--bg-muted);
  font-size: 11.5px;
  font-weight: 500;
  letter-spacing: .04em;
  text-transform: uppercase;
  color: var(--fg-muted);
}

.group__count {
  font-weight: 400;
  color: var(--run-idle);
}

.defect-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 20px;
  border-bottom: 1px solid var(--border-faint);
  color: inherit;
  text-decoration: none;
}

.defect-row:hover {
  background: var(--bg-muted);
}

.defect-row--selected,
.defect-row--selected:hover {
  background: var(--brand-soft);
  box-shadow: inset 2px 0 0 var(--brand-fill);
}

.defect-row__main {
  display: flex;
  align-items: flex-start;
  gap: 9px;
}

.defect-row__severity {
  margin-top: 2px;
}

.defect-row__title {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  line-height: 1.4;
}

.defect-row--selected .defect-row__title {
  font-weight: 500;
}

.defect-row__meta {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-left: 24px;
}

.defect-row__code,
.defect-row__no-jira,
.defect-row__when {
  font-size: 11.5px;
  white-space: nowrap;
}

.defect-row__code {
  font-family: var(--font-mono);
  color: var(--fg-icon);
}

.defect-row__no-jira {
  color: var(--run-skipped);
}

.defect-row__spacer {
  flex: 1;
}

.defect-row__when {
  color: var(--fg-icon);
}
</style>
