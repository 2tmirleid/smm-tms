<template>
  <BaseModal :title="number ? taskCode(projectKey, number) : 'Новая задача'" :width="760" @close="close">
    <p v-if="loadError" role="alert">{{ loadError }}</p>
    <p v-else-if="number && !task" role="status">Загружаем…</p>
    <template v-else>
      <form v-if="editing" id="task-editor" class="task-editor" @submit.prevent="save">
        <label class="task-field">Название
          <input v-model.trim="form.title" class="field" required maxlength="500" autofocus>
        </label>
        <div class="task-fields">
          <label v-for="field in selectFields" :key="field.key" class="task-field">{{ field.label }}
            <select v-model="form[field.key]" class="field">
              <option v-for="(label, value) in field.options" :key="value" :value="value">{{ label }}</option>
            </select>
          </label>
        </div>
        <label class="task-field">Описание
          <textarea v-model="form.description" class="field" rows="6" maxlength="20000" placeholder="Поддерживается Markdown"></textarea>
        </label>
        <fieldset class="task-people">
          <legend>Исполнители</legend>
          <span v-if="!assignable.length" class="task-muted">Нет доступных исполнителей</span>
          <label v-for="person in assignable" :key="person.id">
            <input v-model="form.assigneeIds" type="checkbox" :value="person.id"> {{ fullName(person) }}
          </label>
        </fieldset>
      </form>
      <template v-if="task && !editing">
        <h2 class="task-title">{{ task.title }}</h2>
        <dl class="task-properties">
          <div><dt>Статус</dt><dd>{{ statuses[task.status] }}</dd></div>
          <div><dt>Тип</dt><dd>{{ types[task.type] }}</dd></div>
          <div><dt>Приоритет</dt><dd>{{ priorities[task.priority] }}</dd></div>
          <div><dt>Автор</dt><dd>{{ task.author ? fullName(task.author) : '—' }}</dd></div>
          <div><dt>Создано</dt><dd>{{ dateTimeShort(task.createdAt) }}</dd></div>
          <div><dt>Обновлено</dt><dd>{{ dateTimeShort(task.updatedAt) }}</dd></div>
        </dl>
        <section class="task-section">
          <h3>Исполнители</h3>
          <p>{{ task.assignees.length ? task.assignees.map(fullName).join(', ') : 'Без исполнителя' }}</p>
        </section>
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
            <select v-model="linkNumber" class="field" aria-label="Связать с задачей">
              <option :value="null">Выберите задачу</option>
              <option v-for="option in linkOptions" :key="option.number" :value="option.number">
                {{ taskCode(projectKey, option.number) }} · {{ option.title }}
              </option>
            </select>
            <button type="submit" class="btn" :disabled="busy || linkNumber === null">Связать</button>
          </form>
        </section>
        <section class="task-section">
          <h3>Вложения</h3>
          <AttachmentList :api="resources.attachments" :can-edit="canEdit" tiles/>
        </section>
        <section class="task-section">
          <h3>Комментарии</h3>
          <CommentThread :api="resources.comments" :me="user" :can-comment="canEdit" :can-moderate="canModerate"/>
        </section>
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
import BaseModal from "@/components/BaseModal.vue";
import CommentThread from "@/components/CommentThread.vue";
import MarkdownText from "@/components/MarkdownText.vue";

const SELECT_FIELDS = [
  { key: 'status', label: 'Статус', options: TASK_STATUSES },
  { key: 'type', label: 'Тип', options: TASK_TYPES },
  { key: 'priority', label: 'Приоритет', options: TASK_PRIORITIES },
]

export default {
  components: {AttachmentList, BaseModal, CommentThread, MarkdownText},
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
      form: { title: '', status: 'open', type: 'task', priority: 'low', description: '', assigneeIds: [] },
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
.task-editor, .task-field { display: grid; gap: 8px; }
.task-editor { gap: 16px; }
.task-fields, .task-properties { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.task-properties { margin: 12px 0; }
.task-properties dt, .task-muted { color: var(--fg-muted); }
.task-properties dd { margin: 3px 0 0; overflow-wrap: anywhere; }
.task-title { margin: 0; overflow-wrap: anywhere; }
.task-field :is(input, select, textarea) { width: 100%; }
.task-field textarea { resize: vertical; }
.task-people { display: flex; flex-wrap: wrap; gap: 8px 16px; padding: 8px 12px; border: 1px solid var(--border); border-radius: 8px; }
.task-people label { display: flex; align-items: center; gap: 5px; }
.task-section { margin-top: 18px; }
.task-section h3 { margin: 0 0 8px; font-size: 15px; }
.task-section p { margin: 0; }
.task-links { margin: 0 0 8px; padding: 0; list-style: none; }
.task-links li, .task-link-form { display: flex; align-items: center; gap: 12px; }
.task-links li { justify-content: space-between; margin-bottom: 6px; }
.task-links a { overflow-wrap: anywhere; }
.task-link-form select { min-width: 0; flex: 1; }
.task-error { color: var(--run-failed-fg); }
@media (max-width: 540px) {
  .task-fields, .task-properties { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
