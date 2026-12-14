<template>
  <BaseModal :title="number ? taskCode(projectKey, number) : 'Новая задача'" :width="940" @close="close">
    <template v-if="task && number !== null" #actions>
      <WatchButton class="btn btn-sm task-watch" :project-key="projectKey" kind="tasks" :ref-id="number"/>
    </template>
    <p v-if="loadError" role="alert">{{ loadError }}</p>
    <p v-else-if="number && !task" role="status">Загружаем…</p>
    <template v-else>
      <form v-if="editing" id="task-editor" class="task-editor" @submit.prevent="save">
        <label class="task-field">Название
          <input v-model.trim="form.title" class="field task-title-input" required maxlength="500" autofocus>
        </label>
        <div class="task-detail">
          <div class="task-main">
            <label class="task-field task-section">Описание
              <textarea v-model="form.description" class="field" rows="6" maxlength="20000" placeholder="Поддерживается Markdown"></textarea>
            </label>
            <template v-if="!task">
              <section class="task-section" v-for="section in ['Связанные задачи', 'Вложения', 'Комментарии']" :key="section">
                <h3>{{ section }}</h3>
                <p class="task-muted">Доступно после создания задачи</p>
              </section>
            </template>
          </div>
          <aside class="task-sidebar" aria-label="Свойства задачи">
            <div class="task-edit-properties">
              <div v-for="field in selectFields" :key="field.key" class="task-field">
                <span>{{ field.label }}</span>
                <SelectField v-model="form[field.key]" :options="field.options" :aria-label="field.label"/>
              </div>
            </div>
            <section class="task-assignees">
              <h3>Исполнители</h3>
              <SelectField :model-value="null" :options="assigneeOptions" :disabled="!assigneeOptions.length"
                           :placeholder="assigneeOptions.length ? 'Добавить исполнителя' : 'Нет доступных исполнителей'"
                           aria-label="Добавить исполнителя" @update:model-value="form.assigneeIds.push($event)"/>
              <ul v-if="selectedAssignees.length" class="task-assignee-list task-assignee-list--editable">
                <li v-for="person in selectedAssignees" :key="person.id">
                  <UserAvatar :user="person" :size="20"/>
                  <span class="task-person-name" :title="fullName(person)">{{ fullName(person) }}</span>
                  <button type="button" class="task-person-remove" :aria-label="`Убрать исполнителя: ${fullName(person)}`"
                          @click="form.assigneeIds = form.assigneeIds.filter((id) => id !== person.id)"><XIcon/></button>
                </li>
              </ul>
            </section>
          </aside>
        </div>
      </form>
      <template v-if="task && !editing">
        <h2 class="task-title">{{ task.title }}</h2>
        <div class="task-detail">
          <div class="task-main">
            <section class="task-section">
              <h3>Описание</h3>
              <MarkdownText v-if="task.description" :text="task.description"/>
              <p v-else class="task-muted">Описание не добавлено</p>
            </section>
            <section class="task-section">
              <h3>Связанные задачи</h3>
              <ul v-if="task.links.length" class="task-links">
                <li v-for="link in task.links" :key="link.number">
                  <RouterLink :to="{ name: 'tasks', params: { key: projectKey, task: link.number } }">
                    {{ taskCode(projectKey, link.number) }} · {{ link.title }}
                  </RouterLink>
                  <button v-if="canEdit" type="button" class="link-btn" :disabled="busy"
                          :aria-label="`Убрать связь с ${taskCode(projectKey, link.number)}`" @click="changeLink(link.number, false)">Убрать связь</button>
                </li>
              </ul>
              <p v-else class="task-muted">Связей пока нет</p>
              <form v-if="canEdit && linkOptions.length" class="task-link-form" @submit.prevent="changeLink(linkNumber, true)">
                <SelectField v-model="linkNumber" class="task-link-select" :options="linkChoices"
                             placeholder="Выберите задачу" aria-label="Связать с задачей"/>
                <button type="submit" class="btn" :disabled="busy || linkNumber === null">Связать</button>
              </form>
            </section>
            <section class="task-section">
              <h3>Вложения</h3>
              <AttachmentList :api="resources.attachments" :can-edit="canEdit" tiles/>
            </section>
            <section class="task-section">
              <h3>Комментарии</h3>
              <CommentThread :api="resources.comments" :me="user" :can-comment="canEdit" :members="members" :can-moderate="canModerate"/>
            </section>
          </div>
          <aside class="task-sidebar" aria-label="Свойства задачи">
            <dl class="task-properties">
              <div><dt>Статус</dt><dd>{{ statuses[task.status] }}</dd></div>
              <div><dt>Тип</dt><dd>{{ types[task.type] }}</dd></div>
              <div><dt>Приоритет</dt><dd>{{ priorities[task.priority] }}</dd></div>
              <div><dt>Автор</dt><dd>{{ task.author ? fullName(task.author) : '—' }}</dd></div>
              <div><dt>Создано</dt><dd>{{ dateTimeShort(task.createdAt) }}</dd></div>
              <div><dt>Обновлено</dt><dd>{{ dateTimeShort(task.updatedAt) }}</dd></div>
            </dl>
            <section class="task-assignees">
              <h3>Исполнители</h3>
              <ul v-if="task.assignees.length" class="task-assignee-list">
                <li v-for="person in task.assignees" :key="person.id"><UserAvatar :user="person" :size="20"/>
                  <span class="task-person-name" :title="fullName(person)">{{ fullName(person) }}</span>
                </li>
              </ul>
              <p v-else class="task-muted">Без исполнителя</p>
            </section>
          </aside>
        </div>
      </template>
      <p v-if="actionError" class="task-error" role="alert">{{ actionError }}</p>
    </template>

    <template #footer>
      <button type="button" class="btn" :disabled="busy" @click="editing && task ? cancelEdit() : close()">
        {{ editing ? 'Отмена' : 'Закрыть' }}
      </button>
      <button v-if="editing && !loadError" form="task-editor" class="btn-primary" type="submit" :disabled="busy || !form.title">
        {{ number ? 'Сохранить' : 'Создать' }}
      </button>
      <button v-else-if="task && canEdit" type="button" class="btn-primary" :disabled="busy" @click="startEdit">Редактировать</button>
    </template>
  </BaseModal>
</template>

<script>
import {createTask, getTask, taskResources, updateTask} from "@/api/tasks";
import {getErrorMessage} from "@/api/http";
import {dateTimeShort} from "@/utils/date";
import {fullName} from "@/utils/user";
import {TASK_PRIORITIES, TASK_STATUSES, TASK_TYPES, taskCode} from "@/utils/tasks";
import AttachmentList from "@/components/AttachmentList.vue";
import WatchButton from "@/components/inbox/WatchButton.vue";
import BaseModal from "@/components/BaseModal.vue";
import CommentThread from "@/components/CommentThread.vue";
import {optionsOf} from "@/utils/options";
import SelectField from "@/components/SelectField.vue";
import XIcon from "@/components/Icons/XIcon.vue";
import UserAvatar from "@/components/UserAvatar.vue";
import MarkdownText from "@/components/MarkdownText.vue";

const SELECT_FIELDS = [
  { key: 'status', label: 'Статус', options: optionsOf(TASK_STATUSES) },
  { key: 'type', label: 'Тип', options: optionsOf(TASK_TYPES) },
  { key: 'priority', label: 'Приоритет', options: optionsOf(TASK_PRIORITIES) },
]

export default {
  components: {AttachmentList, BaseModal, CommentThread, MarkdownText, SelectField, UserAvatar, WatchButton, XIcon},
  emits: ['close', 'saved'],
  props: {
    projectKey: { type: String, required: true },
    number: { type: Number, default: null },
    tasks: { type: Array, required: true },
    members: { type: Array, required: true },
    user: { type: Object, required: true },
    canEdit: Boolean,
    canModerate: Boolean,
  },
  data() {
    return {
      task: null, editing: this.number === null, busy: false, loadError: null, actionError: null, linkNumber: null,
      form: { title: '', status: null, type: null, priority: null, description: '', assigneeIds: [] },
      selectFields: SELECT_FIELDS, statuses: TASK_STATUSES, types: TASK_TYPES, priorities: TASK_PRIORITIES,
    }
  },
  computed: {
    resources() {
      return taskResources(this.projectKey, this.number)
    },
    assignable() {
      return this.members.filter(({ user }) => user.active).map(({ user }) => user)
    },
    assigneeOptions() {
      return this.assignable.filter(({ id }) => !this.form.assigneeIds.includes(id))
        .map((user) => ({ value: user.id, label: fullName(user), user }))
    },
    selectedAssignees() {
      return this.assignable.filter(({ id }) => this.form.assigneeIds.includes(id))
    },
    linkChoices() {
      return this.linkOptions.map(({ number, title }) => ({ value: number, label: `${taskCode(this.projectKey, number)} · ${title}` }))
    },
    linkOptions() {
      const linked = new Set(this.task?.links.map(({ number }) => number))
      return this.tasks.filter(({ number }) => number !== this.number && !linked.has(number))
    },
  },
  async created() {
    if (this.number === null) return
    try {
      this.task = await getTask(this.projectKey, this.number)
    } catch (error) {
      this.loadError = getErrorMessage(error)
    }
  },
  methods: {
    taskCode, fullName, dateTimeShort,
    close() {
      if (!this.busy) this.$emit('close')
    },
    startEdit() {
      const { title, status, type, priority, description, assignees } = this.task
      const allowed = new Set(this.assignable.map(({ id }) => id))
      this.form = { title, status, type, priority, description, assigneeIds: assignees.map(({ id }) => id).filter((id) => allowed.has(id)) }
      this.editing = true
    },
    cancelEdit() {
      this.actionError = null
      this.editing = false
    },
    async save() {
      if (this.busy || !this.form.title) return
      await this.request(async () => {
        const fields = { ...this.form }
        for (const { key } of this.selectFields) {
          if (fields[key] === null) delete fields[key]
        }
        if (this.task) {
          const selected = new Set(fields.assigneeIds)
          const allowed = new Set(this.assignable.map(({ id }) => id))
          const original = this.task.assignees.map(({ id }) => id).filter((id) => allowed.has(id))
          if (original.length === selected.size && original.every((id) => selected.has(id))) delete fields.assigneeIds
        }
        const task = this.number === null
            ? await createTask(this.projectKey, fields)
            : await updateTask(this.projectKey, this.number, fields)
        this.task = task
        this.editing = false
        this.$emit('saved', task)
      })
    },
    async changeLink(number, add) {
      if (number === null || this.busy) return
      await this.request(async () => {
        this.task = await (add ? this.resources.link(number) : this.resources.unlink(number))
        this.linkNumber = null
        this.$emit('saved', this.task)
      })
    },
    async request(action) {
      this.busy = true
      this.actionError = null
      try {
        await action()
      } catch (error) {
        this.actionError = getErrorMessage(error)
      } finally {
        this.busy = false
      }
    },
  },
}
</script>

<style scoped>
.task-watch { white-space: nowrap; gap: 6px; }
.task-watch.watch--on { border-color: var(--notice-quote-line); background: var(--brand-soft); color: var(--brand-fill); }
.task-watch.watch--on:hover:not(:disabled) { border-color: var(--brand-fill); color: var(--brand); }
.task-editor, .task-field { display: grid; gap: 8px; }
.task-editor { gap: 16px; }
.task-fields, .task-properties { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.task-properties { margin: 12px 0; }
.task-properties dt, .task-muted { color: var(--fg-muted); }
.task-properties dd { margin: 3px 0 0; overflow-wrap: anywhere; }
.task-title { margin: 0; overflow-wrap: anywhere; }
.task-field :is(input, select, textarea) { width: 100%; }
.task-field textarea { resize: vertical; }
.task-section { margin-top: 18px; }
.task-section h3 { margin: 0 0 8px; font-size: 15px; }
.task-section p { margin: 0; }
.task-links { margin: 0 0 8px; padding: 0; list-style: none; }
.task-links li, .task-link-form { display: flex; align-items: center; gap: 12px; }
.task-links li { justify-content: space-between; margin-bottom: 6px; }
.task-links a { overflow-wrap: anywhere; }
.task-link-select { min-width: 0; flex: 1; }
.task-error { color: var(--run-failed-fg); }
@media (max-width: 540px) {
  .task-fields, .task-properties { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.task-title { font-size: clamp(20px, 3vw, 28px); letter-spacing: -.025em; }
.task-detail { display: grid; grid-template-columns: minmax(0, 1fr) 215px; gap: 24px; align-items: start; margin-top: 16px; }
.task-main { min-width: 0; }
.task-sidebar { background: var(--bg-muted); border: 1px solid var(--border); border-radius: 9px; padding: 14px; }
.task-sidebar .task-properties { grid-template-columns: 1fr; gap: 10px; margin: 0; }
.task-properties dd { font-weight: 600; }
.task-assignees { border-top: 1px solid var(--border); margin-top: 12px; padding-top: 12px; }
.task-assignees :is(h3, p) { margin: 0; font-size: 14px; }
.task-assignees h3 { margin-bottom: 5px; color: var(--fg-secondary); }
.task-main .task-section { margin: 0 0 16px; padding: 0 0 14px; border-bottom: 1px solid var(--border-soft); }
.task-main .task-section:last-child { padding-bottom: 0; margin-bottom: 0; border: 0; }
@media (max-width: 650px) {
  .task-detail { grid-template-columns: 1fr; gap: 16px; }
  .task-sidebar { grid-row: 1; }
  .task-sidebar .task-properties { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.task-editor .task-detail { margin-top: 0; }
.task-edit-properties { display: grid; gap: 12px; }
.task-title-input { font-size: 19px; font-weight: 600; }
.task-assignee-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.task-assignee-list--editable { margin-top: 8px; }
.task-assignee-list li { display: flex; align-items: center; gap: 7px; min-width: 0; min-height: 24px; }
.task-assignee-list li > :first-child { flex: 0 0 auto; }
.task-person-name { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.task-person-remove { display: grid; place-items: center; padding: 3px; border: 0; border-radius: 4px; background: transparent; color: var(--fg-muted); cursor: pointer; }
.task-person-remove:hover { background: var(--bg-selected); color: var(--fg); }
.task-person-remove svg { width: 14px; height: 14px; }
</style>
