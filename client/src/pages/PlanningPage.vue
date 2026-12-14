<template>
  <section class="planning-page">
    <header>
      <h1>{{ title }}</h1>
      <div v-if="project && editable" class="planning-save">
        <span v-if="dirty" role="status">Есть несохранённые изменения</span>
        <button class="btn-primary" type="button" :disabled="!dirty || saving" @click="save">
          {{ saving ? 'Сохраняем…' : 'Сохранить раздел' }}
        </button>
      </div>
    </header>
    <p v-if="projectError" role="alert">{{ projectError }}</p>
    <p v-else-if="!project" role="status">Загружаем…</p>
    <template v-else>
      <p v-if="saveError" role="alert">{{ saveError }}</p>
      <RoadmapEditor v-if="kind === 'roadmap'" :key="projectKey" :content="content" :editable="editable"
                     :project-key="projectKey" :members="members" :tasks="tasks" @change="change"/>
      <div v-if="kind === 'diagrams'" class="planning-views" role="group" aria-label="Вид диаграммы">
        <button class="btn" type="button" :aria-pressed="diagramView === 'erd'" @click="diagramView = 'erd'">ER-диаграммы</button>
        <button class="btn" type="button" :aria-pressed="diagramView === 'canvas'" @click="diagramView = 'canvas'">Блок-схемы</button>
      </div>
      <ErdEditor v-if="kind === 'diagrams' && diagramView === 'erd'" :key="projectKey" :content="content" :editable="editable" @change="change"/>
      <CanvasEditor v-else-if="kind !== 'roadmap'" :key="`${projectKey}:${kind}`" :content="content" :editable="editable"
                    :board="kind === 'boards'" @change="change"/>
    </template>
  </section>
</template>

<script>
import { getPlanning, savePlanning } from '@/api/planning'
import { listTasks } from '@/api/tasks'
import { getErrorMessage } from '@/api/http'
import { canComment } from '@/utils/access'
import projectPage from '@/mixins/projectPage'
import RoadmapEditor from '@/components/planning/RoadmapEditor.vue'
import ErdEditor from '@/components/planning/ErdEditor.vue'
import CanvasEditor from '@/components/planning/CanvasEditor.vue'

export const PLANNING_TITLES = { roadmap: 'Роадмап', diagrams: 'Диаграммы', boards: 'Доски' }

export default {
  components: { RoadmapEditor, CanvasEditor, ErdEditor },
  mixins: [projectPage],
  props: { kind: { type: String, required: true } },
  data: () => ({diagramView: 'erd', content: {}, revision: 0, tasks: [], dirty: false, saving: false, saveError: null}),
  computed: {
    title() { return PLANNING_TITLES[this.kind] },
    editable() { return canComment(this.user, this.project) },
  },
  beforeRouteLeave() { return this.canLeave() },
  beforeRouteUpdate(to, from) {
    return to.params.key === from.params.key && to.name === from.name ? true : this.canLeave()
  },
  mounted() { window.addEventListener('beforeunload', this.beforeUnload) },
  beforeUnmount() { window.removeEventListener('beforeunload', this.beforeUnload) },
  methods: {
    canLeave() { return !this.saving && (!this.dirty || window.confirm('Уйти без сохранения изменений?')) },
    beforeUnload(event) { if (this.dirty) { event.preventDefault(); event.returnValue = '' } },
    async loadSection(key) {
      const kind = this.kind
      this.dirty = false
      this.saveError = null
      const [document, tasks] = await Promise.all([getPlanning(key, kind), kind === 'roadmap' ? listTasks(key) : []])
      if (key !== this.projectKey || kind !== this.kind) return
      this.content = document.content
      this.revision = document.revision
      this.tasks = tasks
    },
    change(content) {
      this.content = content
      this.dirty = true
    },
    async save() {
      if (!this.editable || this.saving || !this.dirty) return
      this.saving = true
      this.saveError = null
      const content = this.content
      try {
        const updated = await savePlanning(this.projectKey, this.kind, this.revision, content)
        this.revision = updated.revision
        this.dirty = this.content !== content
      } catch (error) {
        this.saveError = getErrorMessage(error)
      } finally {
        this.saving = false
      }
    },
  },
}
</script>

<style scoped>
.planning-page { flex: 1; min-width: 0; padding: clamp(14px, 2.5vw, 32px); background: var(--bg-muted); }
.planning-page header, .planning-save { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.planning-page header { justify-content: space-between; margin-bottom: 20px; padding-bottom: 14px; border-bottom: 1px solid var(--border); }
.planning-page h1 { margin: 0; font-size: clamp(24px, 3vw, 30px); letter-spacing: -.025em; }
.planning-save span { color: var(--fg-secondary); font-size: 13px; }
.planning-page [role="alert"] { color: var(--st-failed); }
.planning-views { display: flex; gap: 6px; margin-bottom: 12px; }
.planning-views [aria-pressed="true"] { background: var(--brand-soft); color: var(--brand-fill); }
</style>
