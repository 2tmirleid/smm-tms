<template>
  <div class="defects-page">
    <div v-if="projectError" class="defects-page__message">{{ projectError }}</div>
    <template v-else-if="isLoaded && project">
      <DefectList
          :project-key="projectKey"
          :defects="defects"
          :selected-number="number"
          :user-id="user.id"
          :can-edit="canEdit"
          @create="create"
      />

      <DefectForm
          v-if="panel === 'form'"
          :key="$route.fullPath"
          :project-key="projectKey"
          :number="mode === 'edit' ? number : null"
          :me="user"
          @saved="onSaved"
          @cancel="onCancel"
      />
      <DefectView
          v-else-if="panel === 'view'"
          :key="number"
          :project-key="projectKey"
          :number="number"
          :me="user"
          :can-edit="canEdit"
          :can-delete="canDelete"
          :can-comment="canComment"
          :members="members"
          @changed="reload"
          @deleted="onDeleted"
      />
      <DefectSummary v-else :defects="defects" :project-name="project.name"/>
    </template>
    <div v-else class="defects-page__message">Загружаем…</div>
  </div>
</template>

<script>
import {mapActions} from "pinia";
import {useProjectsStore} from "@/stores/projects";
import projectPage from "@/mixins/projectPage";
import {listDefects} from "@/api/defects";
import {TOAST} from "@/utils/consts";
import {canComment, canDeleteDefects, canEditDefects} from "@/utils/access";
import {isOpenDefect} from "@/utils/defects";
import DefectList from "@/components/defects/DefectList.vue";
import DefectSummary from "@/components/defects/DefectSummary.vue";
import DefectView from "@/components/defects/DefectView.vue";
import DefectForm from "@/components/defects/DefectForm.vue";

/**
 * Дефекты проекта (макеты M1–M4): список слева, справа — сводка, открытый дефект или форма.
 * mode: summary — ничего не выбрано, view — дефект number, new — новый, edit — правка number
 */
export default {
  name: 'DefectsPage',
  components: {DefectList, DefectSummary, DefectView, DefectForm},
  mixins: [projectPage],
  projectSection: 'defects',

  props: {
    mode: { type: String, required: true },
    number: { type: Number, default: null },
  },

  data() {
    return { defects: [], isLoaded: false }
  },

  computed: {

    canEdit() {
      return canEditDefects(this.user, this.project)
    },

    canDelete() {
      return canDeleteDefects(this.user, this.project)
    },

    canComment() {
      return canComment(this.user, this.project)
    },

    // Справа: форма, дефект или сводка. Кто только смотрит, по адресу формы видит дефект или сводку
    panel() {
      if ((this.mode === 'new' || this.mode === 'edit') && this.canEdit) return 'form'
      return this.number === null ? 'summary' : 'view'
    },

  },

  methods: {
    ...mapActions(useProjectsStore, ['setOpenDefectsCount']),

    loadSection(key) {
      this.isLoaded = false
      return this.loadDefects(key).then(() => {
        if (key === this.projectKey) this.isLoaded = true
      })
    },

    async loadDefects(key) {
      const defects = await listDefects(key)
      if (key !== this.projectKey) return
      this.defects = defects
      this.setOpenDefectsCount(key, defects.filter(isOpenDefect).length)
    },

    reload() {
      return this.loadDefects(this.projectKey)
    },

    route(name, number) {
      return { name, params: { key: this.projectKey, ...(number ? { number } : {}) } }
    },

    create() {
      this.$router.push(this.route('defect-new'))
    },

    async onSaved(defect) {
      this.$toast.success(this.mode === 'edit' ? TOAST.TITLES.DEFECTS.SAVED : TOAST.TITLES.DEFECTS.CREATED)
      await this.reload()
      this.$router.push(this.route('defect', defect.number))
    },

    onCancel() {
      if (this.mode === 'edit') this.$router.push(this.route('defect', this.number))
      else this.$router.push(this.route('defects'))
    },

    async onDeleted() {
      await this.reload()
      this.$router.push(this.route('defects'))
    },
  },
}
</script>

<style scoped>
/* Во всю высоту окна: список и правая часть прокручиваются каждый сам по себе */
.defects-page {
  display: flex;
  height: calc(100dvh - var(--h-topbar));
  min-height: 0;
}

.defects-page__message {
  margin: auto;
  color: var(--fg-muted);
}
</style>
