<template>
  <section class="tasks-page" :class="{ 'tasks-page--board': view === 'board' }">
    <header class="tasks-header">
      <div class="tasks-heading"><h1>Задачи</h1><span v-if="project" class="tasks-total">{{ tasks.length }}</span></div>
      <div class="tasks-actions">
        <div class="tasks-toggle" role="group" aria-label="Вид задач">
          <button v-for="(label, value) in views" :key="value" type="button" class="btn"
                  :aria-pressed="view === value" @click="setView(value)">{{ label }}</button>
        </div>
        <button v-if="canEdit" type="button" class="btn-primary" @click="creating = true">
          <PlusIcon/> Новая задача
        </button>
      </div>
    </header>

    <p v-if="projectError" role="alert">{{ projectError }}</p>
    <p v-else-if="!project" role="status" class="tasks-muted">Загружаем…</p>
    <template v-else>
      <p v-if="actionError" role="alert" class="tasks-error">{{ actionError }}</p>
      <div class="tasks-filters" role="search" aria-label="Фильтры задач">
        <SearchInput v-model="query" placeholder="Поиск по номеру или названию" small/>
        <SelectField v-model="typeFilter" class="tasks-filter-select" :options="typeFilterOptions" aria-label="Тип задачи"/>
        <template v-if="view === 'board'">
          <SelectField v-model="priorityFilter" class="tasks-filter-select" :options="priorityFilterOptions" aria-label="Приоритет задачи"/>
          <SelectField v-model="assigneeFilter" class="tasks-filter-select" :options="assigneeFilterOptions" aria-label="Исполнитель"/>
          <SelectField v-model="statusFilter" class="tasks-filter-select" :options="statusFilterOptions" aria-label="Статус задачи"/>
        </template>
        <SelectField v-else v-model="sortBy" class="tasks-filter-select" :options="sortOptions" aria-label="Сортировка задач"/>
        <button v-if="hasFilters" type="button" class="link-btn" @click="clearFilters">Сбросить</button>
      </div>
      <p v-if="hasFilters && !visibleTasks.length" class="tasks-muted" role="status">Задачи не найдены.</p>
      <div v-else-if="view === 'board'" class="tasks-board" :class="{ 'tasks-board--single': statusFilter }">
        <section v-for="lane in lanes" :key="lane.status" class="tasks-lane"
                 :class="{ 'tasks-lane--target': target === lane.status }"
                 @dragover="dragOver($event, lane.status)" @dragleave="dragLeave($event, lane.status)" @drop="drop($event, lane.status)">
          <header class="tasks-lane-head">
            <h2><span class="tasks-dot" :data-status="lane.status"></span>{{ lane.title }}</h2>
            <span class="tasks-muted">{{ lane.tasks.length }}</span>
          </header>
          <div class="tasks-lane-content">
          <p v-if="!lane.tasks.length" class="tasks-muted tasks-lane-empty">Нет задач</p>
          <RouterLink v-for="task in lane.tasks" :key="task.number" :to="taskRoute(task.number)"
                      class="tasks-card" :draggable="canEdit && !moving" @dragstart="startDrag($event, task)" @dragend="endDrag">
            <span class="tasks-card-top"><span class="task-key">{{ taskCode(projectKey, task.number) }}</span><span class="task-kind" :data-type="task.type">{{ types[task.type] }}</span></span>
            <strong>{{ task.title }}</strong>
            <span class="tasks-card-foot">
              <span class="task-priority" :data-priority="task.priority">{{ priorities[task.priority] }}</span>
              <span v-if="task.assignees.length" class="task-avatars" :aria-label="assigneeNames(task)" :title="assigneeNames(task)">
                <UserAvatar v-for="person in task.assignees.slice(0, 3)" :key="person.id" :user="person" :size="22"/>
                <span v-if="task.assignees.length > 3">+{{ task.assignees.length - 3 }}</span>
              </span>
            </span>
          </RouterLink>
          </div>
        </section>
      </div>
      <p v-else-if="!tasks.length" class="tasks-muted">Задач пока нет.</p>
      <div v-else class="tasks-list">
        <table>
          <thead>
            <tr><th scope="col">Задача</th><th scope="col">Статус</th><th scope="col">Тип</th><th scope="col">Приоритет</th>
                <th scope="col">Исполнители</th><th scope="col">Обновлено</th></tr>
          </thead>
          <tbody>
            <tr v-for="task in sortedTasks" :key="task.number">
              <td><RouterLink :to="taskRoute(task.number)" class="tasks-list-link">
                <span class="tasks-muted">{{ taskCode(projectKey, task.number) }}</span> {{ task.title }}
              </RouterLink></td>
              <td><span class="tasks-status"><span class="tasks-dot" :data-status="task.status"></span>{{ statuses[task.status] }}</span></td>
              <td>{{ types[task.type] }}</td>
              <td><span class="task-priority" :data-priority="task.priority">{{ priorities[task.priority] }}</span></td>
              <td>{{ assigneeNames(task) || '—' }}</td>
              <td>{{ dateTimeShort(task.updatedAt) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <TaskDialog v-if="creating || number !== null" :key="`${projectKey}:${number ?? 'new'}`"
                  :project-key="projectKey" :number="number" :tasks="tasks" :members="members" :user="user"
                  :can-edit="canEdit" :can-moderate="canModerate" @close="closeTask" @saved="taskSaved"/>
    </template>
  </section>
</template>

<script>
import {listTasks, updateTask} from "@/api/tasks";
import {getErrorMessage} from "@/api/http";
import projectPage from "@/mixins/projectPage";
import {canComment, canModerateProjectComments} from "@/utils/access";
import {dateTimeShort} from "@/utils/date";
import {readStored, writeStored} from "@/utils/storage";
import {TASK_PRIORITIES, TASK_STATUSES, TASK_TYPES, taskCode} from "@/utils/tasks";
import {fullName} from "@/utils/user";
import PlusIcon from "@/components/Icons/PlusIcon.vue";
import {optionsOf} from "@/utils/options";
import SelectField from "@/components/SelectField.vue";
import SearchInput from "@/components/SearchInput.vue";
import UserAvatar from "@/components/UserAvatar.vue";
import TaskDialog from "@/components/tasks/TaskDialog.vue";

const PRIORITY_ORDER = ['critical', 'important', 'low']
const STATUS_ORDER = Object.keys(TASK_STATUSES)
const BOARD_STATUS_ORDER = ['analysis', ...STATUS_ORDER.filter((status) => status !== 'analysis')]
const names = new Intl.Collator('ru', { sensitivity: 'base' })
const SORT_OPTIONS = optionsOf({ newest: 'По номеру ↓', updated: 'По обновлению ↓', priority: 'По приоритету', assignee: 'По исполнителю', status: 'По статусу' })
const firstAssignee = (task) => task.assignees.map(fullName).sort(names.compare)[0]

const VIEWS = { board: 'Канбан', list: 'Список' }
const viewKey = (key) => `tms:tasks-view:${key}`
const storedView = (key) => readStored(viewKey(key)) === 'list' ? 'list' : 'board'

export default {
  name: 'TasksPage',
  components: {PlusIcon, SearchInput, SelectField, TaskDialog, UserAvatar},
  mixins: [projectPage],
  projectSection: 'tasks',
  props: { number: { type: Number, default: null } },
  data() {
    return {
      query: '', typeFilter: '', priorityFilter: '', assigneeFilter: '', statusFilter: '', sortBy: 'newest',
      tasks: [], creating: false, view: storedView(this.projectKey), moving: null, dragging: null, target: null, actionError: null,
      views: VIEWS, sortOptions: SORT_OPTIONS, statuses: TASK_STATUSES, types: TASK_TYPES, priorities: TASK_PRIORITIES,
    }
  },
  computed: {
    priorityFilterOptions() { return [{ value: '', label: 'Все приоритеты' }, ...optionsOf(this.priorities)] },
    statusFilterOptions() { return [{ value: '', label: 'Все статусы' }, ...optionsOf(this.statuses)] },
    assigneeFilterOptions() {
      const people = new Map(this.tasks.flatMap((task) => task.assignees).map((person) => [person.id, person]))
      const options = [...people.values()].map((user) => ({ value: user.id, label: fullName(user), user }))
        .sort((a, b) => names.compare(a.label, b.label))
      return [{ value: '', label: 'Все исполнители' }, { value: 'unassigned', label: 'Без исполнителя' }, ...options]
    },
    typeFilterOptions() { return [{ value: '', label: 'Все типы' }, ...optionsOf(this.types)] },
    canEdit() { return canComment(this.user, this.project) },
    canModerate() { return canModerateProjectComments(this.user, this.project) },
    hasFilters() {
      return Boolean(this.query.trim() || this.typeFilter
        || (this.view === 'board' && (this.priorityFilter || this.assigneeFilter || this.statusFilter)))
    },
    visibleTasks() {
      const query = this.query.trim().toLowerCase()
      return this.tasks.filter((task) =>
        (!this.typeFilter || task.type === this.typeFilter)
        && (this.view !== 'board' || this.matchesBoardFilters(task))
        && (!query || String(task.number) === query || taskCode(this.projectKey, task.number).toLowerCase().includes(query)
          || task.title.toLowerCase().includes(query)))
    },
    sortedTasks() {
      const compare = {
        updated: (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
        priority: (a, b) => PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority),
        status: (a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status),
        assignee: (a, b) => {
          const left = firstAssignee(a)
          const right = firstAssignee(b)
          return Number(!left) - Number(!right) || names.compare(left ?? '', right ?? '')
        },
      }[this.sortBy]
      return [...this.visibleTasks].sort((a, b) => (compare?.(a, b) || 0) || b.number - a.number)
    },
    lanes() {
      return BOARD_STATUS_ORDER
        .filter((status) => !this.statusFilter || status === this.statusFilter)
        .map((status) => ({
          status, title: TASK_STATUSES[status], tasks: this.visibleTasks.filter((task) => task.status === status),
        }))
    },
  },
  watch: {
    number() { this.creating = false },
  },
  methods: {
    dateTimeShort, taskCode,
    matchesBoardFilters(task) {
      const matchesAssignee = this.assigneeFilter === 'unassigned'
        ? task.assignees.length === 0
        : !this.assigneeFilter || task.assignees.some(({ id }) => id === this.assigneeFilter)
      return matchesAssignee && (!this.priorityFilter || task.priority === this.priorityFilter)
        && (!this.statusFilter || task.status === this.statusFilter)
    },
    clearFilters() {
      this.query = ''
      this.typeFilter = ''
      if (this.view === 'board') this.clearBoardFilters()
    },
    clearBoardFilters() {
      this.priorityFilter = ''
      this.assigneeFilter = ''
      this.statusFilter = ''
    },
    async loadSection(key) {
      this.clearFilters()
      this.clearBoardFilters()
      this.sortBy = 'newest'
      this.view = storedView(key)
      this.tasks = []
      this.creating = false
      this.actionError = null
      this.moving = null
      this.endDrag()
      const tasks = await listTasks(key)
      if (key === this.projectKey) this.tasks = tasks
    },
    setView(view) {
      this.view = view
      writeStored(viewKey(this.projectKey), view)
    },
    assigneeNames(task) { return task.assignees.map(fullName).join(', ') },
    taskRoute(number) {
      return { name: 'tasks', params: { key: this.projectKey, task: number ?? '' } }
    },
    closeTask() {
      this.creating = false
      if (this.number !== null) this.$router.push(this.taskRoute())
    },
    storeTask(task) {
      const index = this.tasks.findIndex(({ number }) => number === task.number)
      if (index === -1) this.tasks.unshift(task)
      else this.tasks.splice(index, 1, task)
    },
    taskSaved(task) {
      this.storeTask(task)
      if (this.creating) {
        this.creating = false
        this.$router.replace(this.taskRoute(task.number))
      }
    },
    startDrag(event, task) {
      if (!this.canEdit || this.moving) return event.preventDefault()
      this.dragging = task
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', taskCode(this.projectKey, task.number))
    },
    dragOver(event, status) {
      if (!this.dragging || this.dragging.status === status) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'
      this.target = status
    },
    dragLeave(event, status) {
      if (this.target === status && !event.currentTarget.contains(event.relatedTarget)) this.target = null
    },
    endDrag() {
      this.dragging = null
      this.target = null
    },
    async drop(event, status) {
      const task = this.dragging
      this.endDrag()
      if (!task || !this.canEdit || this.moving || task.status === status) return
      event.preventDefault()
      const key = this.projectKey
      const move = Symbol('task move')
      this.moving = move
      this.actionError = null
      try {
        const updated = await updateTask(key, task.number, { status })
        if (key === this.projectKey) this.storeTask(updated)
      } catch (error) {
        if (key === this.projectKey) this.actionError = getErrorMessage(error)
      } finally {
        if (this.moving === move) this.moving = null
      }
    },
  },
}
</script>

<style scoped>
.tasks-page { flex: 1; min-width: 0; overflow: auto; padding: 24px; }
.tasks-header, .tasks-actions, .tasks-toggle, .tasks-card-top, .tasks-card-foot, .tasks-lane-head,
.tasks-lane-head h2, .task-avatars, .tasks-status { display: flex; align-items: center; }
.tasks-header { justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
.tasks-header h1 { margin: 0; font-size: 26px; }
.tasks-actions { gap: 12px; flex-wrap: wrap; }
.tasks-toggle { gap: 4px; }
.tasks-toggle [aria-pressed='true'] { background: var(--bg-muted); color: var(--fg-strong-2); box-shadow: inset 0 0 0 1px currentColor; }
.tasks-board { display: grid; grid-template-columns: repeat(5, minmax(210px, 1fr)); gap: 14px; overflow-x: auto; padding: 2px 0 12px; align-items: stretch; }
.tasks-lane { background: var(--bg-muted); min-height: 180px; border-radius: 10px; padding: 10px; border: 1px solid transparent; }
.tasks-lane--target { border-color: currentColor; }
.tasks-lane-head, .tasks-card-top, .tasks-card-foot { justify-content: space-between; gap: 8px; }
.tasks-lane-head { padding: 3px 4px 10px; }
.tasks-lane-head h2 { margin: 0; font-size: 14px; gap: 8px; }
.tasks-lane-empty { margin: 14px 4px; font-size: 13px; }
.tasks-card { background: var(--bg); color: var(--fg-strong-2); border: 1px solid var(--border);
  border-radius: 8px; padding: 11px; display: grid; gap: 8px; text-decoration: none; margin-bottom: 8px; }
.tasks-card:hover { border-color: currentColor; }
.tasks-card[draggable='true'] { cursor: grab; }
.tasks-card strong, .tasks-list-link { overflow-wrap: anywhere; }
.tasks-card-top { color: var(--fg-muted); font-size: 12px; }
.tasks-muted { color: var(--fg-muted); }
.tasks-error { color: var(--run-failed-fg); }
.task-priority { font-size: 12px; white-space: nowrap; color: var(--fg-muted); }
.task-priority[data-priority='important'] { color: var(--run-blocked-fg); }
.task-priority[data-priority='critical'] { color: var(--run-failed-fg); }
.task-avatars { gap: 3px; font-size: 12px; }
.tasks-dot { width: 8px; height: 8px; flex: 0 0 8px; border-radius: 50%; background: #8490a0; }
.tasks-dot[data-status='in_progress'] { background: #4380d8; }
.tasks-dot[data-status='review'] { background: #b88628; }
.tasks-dot[data-status='done'] { background: #368660; }
.tasks-status { gap: 6px; white-space: nowrap; }
.tasks-list { overflow-x: auto; }
.tasks-list table { border-collapse: collapse; width: 100%; text-align: left; font-size: 14px; }
.tasks-list :is(th, td) { padding: 12px; border-bottom: 1px solid var(--border); }
.tasks-list th { white-space: nowrap; background: var(--bg-muted); }
.tasks-list td { min-width: 105px; }
.tasks-list td:first-child { min-width: 240px; }
.tasks-list-link { display: inline-flex; gap: 8px; color: var(--fg-strong-2); text-decoration: none; }
.tasks-list-link:hover { text-decoration: underline; }
@media (max-width: 560px) { .tasks-page { padding: 14px; } }

.tasks-page { background: var(--bg-muted); }
.tasks-header { margin-bottom: 14px; }
.tasks-heading, .tasks-filters { display: flex; align-items: center; gap: 10px; }
.tasks-total { padding: 2px 8px; border-radius: 6px; background: var(--bg-selected); color: var(--fg-secondary); font-variant-numeric: tabular-nums; }
.tasks-toggle { border: 1px solid var(--border); border-radius: 8px; padding: 3px; background: var(--bg); }
.tasks-toggle .btn { border: 0; min-height: 28px; }
.tasks-toggle [aria-pressed='true'] { background: #e8efed; color: #224c44; box-shadow: none; }
.tasks-filters { flex-wrap: wrap; margin-bottom: 20px; padding: 10px; border: 1px solid var(--border); border-radius: 10px; background: var(--bg); }
.tasks-filters :deep(.search) { flex: 1 1 230px; }
.tasks-filter-select { width: 160px; max-width: 100%; }
.tasks-lane { background: #eff2f4; border-color: #e5e9ec; }
.tasks-lane--target { background: #e4efec; border-color: #578277; }
.tasks-card { box-shadow: 0 1px 2px #172a3a12; }
.tasks-card:hover { border-color: #648e85; }
.tasks-card strong { font-size: 14px; font-weight: 600; }
.task-key { font-family: var(--font-mono); color: var(--link); }
.task-kind { padding: 2px 6px; border-radius: 4px; background: #edf2f5; color: #3c5264; }
.task-kind[data-type='bug'] { background: #f9eeeb; color: #813e35; }
.task-priority { display: inline-block; padding: 2px 6px; border-radius: 4px; background: var(--bg-selected); }
.task-priority[data-priority='important'] { background: #f7efdc; color: #725312; }
.task-priority[data-priority='critical'] { background: #fae9e6; color: #8c3730; }
.tasks-list { border: 1px solid var(--border); border-radius: 10px; background: var(--bg); }
.tasks-list th { background: var(--bg-head); color: var(--fg-secondary); font-size: 13px; font-weight: 600; }
.tasks-list tbody tr:hover { background: var(--bg-muted); }
.tasks-list tbody tr:last-child td { border-bottom: 0; }
.tasks-board--single { grid-template-columns: minmax(225px, 360px); }
.tasks-page--board { height: calc(100dvh - var(--h-topbar)); box-sizing: border-box; flex: none; display: flex; flex-direction: column; overflow: hidden; }
.tasks-page--board .tasks-filters { flex-shrink: 0; }
.tasks-board { flex: 1; min-height: 0; overflow-y: hidden; }
.tasks-lane { display: flex; flex-direction: column; min-height: 0; }
.tasks-lane-head { flex-shrink: 0; }
.tasks-lane-content { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior-y: contain; scrollbar-gutter: stable; }
.tasks-dot[data-status="analysis"] { background: #8157b0; }
</style>
