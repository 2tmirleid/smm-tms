<template>
  <div class="roadmap">
    <div class="plan-controls roadmap-toolbar">
      <div class="plan-segment" role="group" aria-label="Период">
      <button class="btn" type="button" aria-label="Предыдущий период" @click="anchor -= span"><ArrowLeftIcon/></button>
      <button class="btn" type="button" @click="resetPeriod">Сегодня</button>
      <button class="btn" type="button" aria-label="Следующий период" @click="anchor += span"><ArrowRightIcon/></button>
      </div>
      <div class="plan-segment" role="group" aria-label="Масштаб">
      <button v-for="(label, value) in scales" :key="value" class="btn" type="button" :aria-pressed="scale === value"
              @click="changeScale(value)">{{ label }}</button>
      </div>
      <button v-if="editable" class="btn roadmap-add" type="button" @click="renameLane()"><PlusIcon/> Направление</button>
    </div>
    <div v-if="!lanes.length" class="roadmap-empty"><PlanIcon/><p>{{ editable ? 'Добавьте первое направление, чтобы запланировать инициативы и вехи.' : 'В роадмапе пока нет направлений.' }}</p></div>
    <div v-else class="roadmap-scroll" tabindex="0" aria-label="Шкала роадмапа">
      <div class="roadmap-grid" :style="{ '--periods': periods.length }">
        <div class="roadmap-header"><span>Направление</span><span v-for="period in periods" :key="period">{{ period }}</span></div>
        <section v-for="lane in lanes" :key="lane.id" class="roadmap-lane">
          <div class="roadmap-lane-title">
            <strong>{{ lane.title }}</strong>
            <template v-if="editable">
              <button class="link-btn" type="button" @click="renameLane(lane)">Переименовать</button>
              <button class="link-btn" type="button" @click="openEntry(lane.id, 'initiative')">+ Инициатива</button>
              <button class="link-btn" type="button" @click="openEntry(lane.id, 'milestone')">+ Веха</button>
              <button v-if="!laneEntries(lane.id).length" class="link-btn" type="button" @click="removeLane(lane.id)">Удалить</button>
            </template>
            <details v-if="laneEntries(lane.id).some((entry) => !placement(entry))">
              <summary>За пределами периода</summary>
              <button v-for="entry in laneEntries(lane.id).filter((item) => !placement(item))" :key="entry.id"
                      class="link-btn" type="button" @click="openEntry(lane.id, entry.kind, entry)">{{ entry.title }}</button>
            </details>
          </div>
          <div class="roadmap-timeline">
            <div v-for="entry in laneEntries(lane.id).filter(placement)" :key="entry.id" class="roadmap-track">
              <button class="roadmap-entry" :data-kind="entry.kind" :data-status="entry.status" :style="placement(entry)"
                      type="button" :title="entry.title" @click="openEntry(lane.id, entry.kind, entry)">
                <span v-if="entry.kind === 'milestone'" aria-hidden="true">◆</span>
                {{ entry.title }}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>

    <BaseModal v-if="laneDraft" title="Направление" @close="laneDraft = null">
      <form id="roadmap-lane-form" @submit.prevent="saveLane">
        <label class="plan-field">Название <input v-model.trim="laneDraft.title" class="field" required maxlength="120"></label>
      </form>
      <template #footer><button class="btn-primary" type="submit" form="roadmap-lane-form">Сохранить</button></template>
    </BaseModal>
    <BaseModal v-if="draft" :title="draft.kind === 'milestone' ? 'Веха' : 'Инициатива'" :width="660" @close="draft = null">
      <form id="roadmap-entry-form" class="plan-form" @submit.prevent="saveEntry">
        <label class="plan-field">Название <input v-model.trim="draft.title" class="field" required maxlength="180" :disabled="!editable"></label>
        <label class="plan-field">Цель <textarea v-model="draft.goal" class="field" rows="3" maxlength="4000" :disabled="!editable"></textarea></label>
        <div class="plan-controls">
          <label class="plan-field">{{ draft.kind === 'milestone' ? 'Дата' : 'Начало' }}
            <input v-model="draft.start" class="field" type="date" required :disabled="!editable"></label>
          <label v-if="draft.kind === 'initiative'" class="plan-field">Окончание
            <input v-model="draft.end" class="field" type="date" required :min="draft.start" :disabled="!editable"></label>
          <div class="plan-field"><span>Состояние</span>
            <SelectField v-model="draft.status" :options="statusOptions" :disabled="!editable" aria-label="Состояние"/>
          </div>
        </div>
        <div class="plan-field"><span>Ответственный</span>
          <SelectField v-model="draft.owner" :options="ownerOptions" :disabled="!editable" aria-label="Ответственный"/>
        </div>
        <div>
          <strong>Задачи</strong>
          <p v-if="draft.tasks.length">Готово {{ linkedDone }} из {{ draft.tasks.length }}</p>
          <ul class="plan-links">
            <li v-for="number in draft.tasks" :key="number">
              <RouterLink v-if="tasks.some((task) => task.number === number)" :to="{ name: 'tasks', params: {key: projectKey, task: number} }">
                {{ projectKey }}-{{ number }} · {{ tasks.find((task) => task.number === number)?.title }}
              </RouterLink>
              <span v-else>{{ projectKey }}-{{ number }}</span>
              <button v-if="editable" type="button" class="link-btn" @click="draft.tasks = draft.tasks.filter((id) => id !== number)">Убрать</button>
            </li>
          </ul>
          <SelectField v-if="editable" :model-value="null" :options="taskOptions" aria-label="Привязать задачу"
                       placeholder="Привязать задачу" @update:model-value="addTask"/>
        </div>
      </form>
      <template #footer>
        <button v-if="editable && draft.id" type="button" class="btn" @click="removeEntry">Удалить</button>
        <button type="button" class="btn" @click="draft = null">Закрыть</button>
        <button v-if="editable" type="submit" class="btn-primary" form="roadmap-entry-form">Сохранить</button>
      </template>
    </BaseModal>
  </div>
</template>

<script>
import { planningId } from '@/utils/planning'
import SelectField from '@/components/SelectField.vue'
import ArrowLeftIcon from '@/components/Icons/ArrowLeftIcon.vue'
import ArrowRightIcon from '@/components/Icons/ArrowRightIcon.vue'
import PlusIcon from '@/components/Icons/PlusIcon.vue'
import PlanIcon from '@/components/Icons/PlanIcon.vue'
import { optionsOf } from '@/utils/options'
import BaseModal from '@/components/BaseModal.vue'
import { fullName } from '@/utils/user'

const monthOf = (date) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1
const now = () => { const date = new Date(); return date.getFullYear() * 12 + date.getMonth() }
const currentDate = () => new Date().toLocaleDateString('sv-SE')

export default {
  components: { BaseModal, SelectField, ArrowLeftIcon, ArrowRightIcon, PlusIcon, PlanIcon },
  props: { content: Object, editable: Boolean, projectKey: String, tasks: Array, members: Array },
  emits: ['change'],
  data: () => ({ scale: 'month', anchor: now(), scales: {month: 'Месяцы', quarter: 'Кварталы'}, draft: null, laneDraft: null }),
  computed: {
    lanes() { return this.content.lanes ?? [] },
    entries() { return this.content.entries ?? [] },
    span() { return this.scale === 'month' ? 6 : 12 },
    periods() {
      const step = this.scale === 'month' ? 1 : 3
      return Array.from({length: this.span / step}, (_, index) => {
        const month = this.anchor + step * index
        const year = Math.floor(month / 12)
        return step === 1
          ? new Intl.DateTimeFormat('ru', {month: 'short', year: 'numeric'}).format(new Date(year, month % 12, 1))
          : `${Math.floor(month % 12 / 3) + 1} кв. ${year}`
      })
    },
    statusOptions() { return optionsOf({planned: 'Запланировано', active: 'В работе', risk: 'Под риском', done: 'Готово'}) },
    ownerOptions() {
      return [{value: null, label: 'Без ответственного'}, ...this.members.map(({user}) => ({value: user.id, label: fullName(user), user}))]
    },
    taskOptions() {
      return this.tasks.filter(({number}) => !this.draft?.tasks.includes(number))
        .map(({number, title}) => ({value: number, label: `${this.projectKey}-${number} · ${title}`}))
    },
    linkedDone() { return this.tasks.filter((task) => task.status === 'done' && this.draft.tasks.includes(task.number)).length },
  },
  methods: {
    fullName,
    resetPeriod() { this.anchor = now(); if (this.scale === 'quarter') this.anchor -= this.anchor % 3 },
    changeScale(scale) { this.scale = scale; if (scale === 'quarter') this.anchor -= this.anchor % 3 },
    laneEntries(laneId) { return this.entries.filter((entry) => entry.laneId === laneId) },
    placement(entry) {
      const start = monthOf(entry.start) - this.anchor
      const end = monthOf(entry.kind === 'milestone' ? entry.start : entry.end) - this.anchor + 1
      if (start >= this.span || end <= 0) return null
      return {marginLeft: `${Math.max(start, 0) * 100 / this.span}%`, width: `${(Math.min(end, this.span) - Math.max(start, 0)) * 100 / this.span}%`}
    },
    renameLane(lane) { this.laneDraft = lane ? {...lane} : {title: ''} },
    saveLane() {
      if (!this.laneDraft.title) return
      const lane = {...this.laneDraft, id: this.laneDraft.id ?? planningId()}
      const lanes = this.laneDraft.id ? this.lanes.map((item) => item.id === lane.id ? lane : item) : [...this.lanes, lane]
      this.$emit('change', {...this.content, lanes})
      this.laneDraft = null
    },
    removeLane(laneId) { this.$emit('change', {...this.content, lanes: this.lanes.filter((lane) => lane.id !== laneId)}) },
    openEntry(laneId, kind, entry) {
      this.draft = entry ? {...entry, tasks: [...entry.tasks]}
        : {laneId, kind, title: '', goal: '', start: currentDate(), end: currentDate(), status: 'planned', owner: null, tasks: []}
    },
    addTask(number) { this.draft.tasks.push(number) },
    saveEntry() {
      if (!this.editable || !this.draft.title) return
      const entry = {...this.draft, id: this.draft.id ?? planningId()}
      const entries = this.draft.id ? this.entries.map((item) => item.id === entry.id ? entry : item) : [...this.entries, entry]
      this.$emit('change', {...this.content, entries})
      this.draft = null
    },
    removeEntry() {
      this.$emit('change', {...this.content, entries: this.entries.filter((item) => item.id !== this.draft.id)})
      this.draft = null
    },
  },
}
</script>

<style scoped>
.plan-controls { display: flex; flex-wrap: wrap; align-items: end; gap: 8px; }
.plan-controls [aria-pressed="true"] { background: var(--brand-soft); color: var(--brand-fill); }
.roadmap-scroll { overflow: auto; margin-top: 16px; }
.roadmap-grid { min-width: 760px; border: 1px solid var(--border); border-radius: 10px; }
.roadmap-header { display: grid; grid-template-columns: 180px repeat(var(--periods), minmax(0, 1fr)); background: var(--bg-head); }
.roadmap-header span { padding: 10px; border-right: 1px solid var(--border); }
.roadmap-lane { display: grid; grid-template-columns: 180px minmax(0, 1fr); border-top: 1px solid var(--border); }
.roadmap-lane-title { display: grid; align-content: start; justify-items: start; gap: 5px; padding: 10px; overflow-wrap: anywhere; min-width: 0; }
.roadmap-timeline { padding-block: 8px; background: repeating-linear-gradient(to right, var(--border) 0 1px, transparent 1px calc(100% / var(--periods))); }
.roadmap-track { padding-block: 3px; }
.roadmap-entry { display: block; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; border: 1px solid transparent; border-radius: 5px; padding: 5px 8px; text-align: left; background: var(--brand-soft); color: var(--brand-fill); cursor: pointer; }
.roadmap-entry[data-kind="milestone"] { background: var(--bg-head); border-color: var(--border); }
.roadmap-entry[data-status="risk"] { background: #fae9e6; color: #8c3730; }
.roadmap-entry[data-status="done"] { background: #eaf3ed; color: #2f6544; }
.plan-form, .plan-field { display: grid; gap: 8px; }
.plan-form { gap: 14px; }
.plan-field :is(input,textarea,select) { width: 100%; }
.plan-links { margin: 8px 0; padding-left: 18px; }
.plan-links button { margin-left: 8px; }

.roadmap { --plan-direction-width: 205px; }
.roadmap-toolbar { align-items: center; padding: 10px 12px; background: var(--bg); border: 1px solid var(--border); border-radius: 12px; }
.plan-segment { display: flex; padding: 3px; gap: 2px; background: var(--bg-head); border: 1px solid var(--border-soft); border-radius: 9px; }
.plan-segment .btn { min-height: 30px; height: 30px; border: 0; background: transparent; padding-inline: 9px; }
.plan-segment [aria-pressed="true"] { background: var(--bg); color: var(--brand-fill); box-shadow: 0 1px 3px #1626451f; }
.roadmap-add { margin-inline-start: auto; }
.roadmap-grid { background: var(--bg); overflow: hidden; }
.roadmap-header { grid-template-columns: var(--plan-direction-width) repeat(var(--periods), minmax(0, 1fr)); }
.roadmap-header span { padding: 12px 14px; font-size: 13px; font-weight: 600; color: var(--fg-secondary); }
.roadmap-lane { grid-template-columns: var(--plan-direction-width) minmax(0, 1fr); min-height: 108px; }
.roadmap-lane-title { padding: 14px; gap: 7px; background: var(--bg); }
.roadmap-lane-title strong { font-size: 15px; }
.roadmap-lane-title .link-btn { font-size: 13px; }
.roadmap-timeline { background-color: var(--bg-muted); }
.roadmap-entry { font: 600 13px/1.5 var(--font-ui); padding: 6px 10px; border-radius: 7px;
  border-inline-start: 3px solid currentColor; box-shadow: 0 1px 2px #16264512; }
.roadmap-entry[data-status="active"] { background: #e4efed; color: #295f54; }
.roadmap-entry:hover { filter: brightness(.96); }
.roadmap-empty { display: grid; place-items: center; padding: 42px 20px; margin-top: 16px; border: 1px dashed var(--border-dashed);
  border-radius: 12px; background: var(--bg); color: var(--fg-secondary); text-align: center; }
.roadmap-empty svg { width: 28px; height: 28px; color: var(--brand-fill); }
.roadmap-empty p { margin: 10px 0 0; }
.plan-field { min-width: 0; }
.plan-form .plan-controls > * { flex: 1 1 140px; }
.plan-field textarea { resize: vertical; }
</style>
