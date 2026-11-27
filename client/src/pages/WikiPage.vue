<template>
  <div class="wiki">
    <WikiTree
        :project-key="projectKey"
        :selected-page-id="pageId"
        :can-write="canWrite"
        @open="open"
        @create-page="startCreate"
    />

    <div v-if="projectError" class="wiki__message">{{ projectError }}</div>
    <template v-else-if="project">
      <WikiEditor
          v-if="pageId && editing"
          :key="`edit-${pageId}`"
          :project-key="projectKey"
          :page-id="pageId"
          :members="members"
          @changed="onPageChanged"
          @published="onPublished"
          @cancelled="openPage(pageId)"
      />
      <WikiArticle
          v-else-if="pageId"
          :project-key="projectKey"
          :page-id="pageId"
          :project="project"
          :members="members"
          @changed="onPageChanged"
          @deleted="onPageDeleted"
      />
      <WikiHome v-else :project-key="projectKey" :project-name="project.name" :can-write="canWrite" @create-page="startCreate"/>
    </template>

    <NewWikiPageModal
        v-if="creating"
        :project-key="projectKey"
        :initial-section-id="creating.sectionId"
        :initial-template-id="creating.templateId"
        :can-manage-templates="canManageTemplates"
        @created="onCreated"
        @close="creating = null"
    />
  </div>
</template>

<script>
import {mapActions, mapWritableState} from "pinia";
import {usePageStore} from "@/stores/page";
import {useWikiTreeStore} from "@/stores/wikiTree";
import projectPage from "@/mixins/projectPage";
import {canPinWiki, canWriteWiki} from "@/utils/access";
import NewWikiPageModal from "@/components/wiki/NewWikiPageModal.vue";
import WikiArticle from "@/components/wiki/WikiArticle.vue";
import WikiEditor from "@/components/wiki/WikiEditor.vue";
import WikiHome from "@/components/wiki/WikiHome.vue";
import WikiTree from "@/components/wiki/WikiTree.vue";

/**
 * «Вики» проекта (макеты N1–N3): дерево разделов слева, справа — главная вики, открытая страница
 * (/projects/BILL/wiki/57) или её редактор (…/57/edit). Видят все участники проекта, создают страницы и разделы — тоже все
 */
export default {
  name: 'WikiPage',
  components: {NewWikiPageModal, WikiArticle, WikiEditor, WikiHome, WikiTree},
  mixins: [projectPage],
  projectSection: 'wiki',

  props: {
    /** Открытая страница; null — главная вики */
    pageId: { type: Number, default: null },
    /** Страница открыта в редакторе (/projects/BILL/wiki/57/edit) */
    editing: { type: Boolean, default: false },
  },

  data() {
    return { creating: null }
  },

  computed: {
    ...mapWritableState(usePageStore, {pageTitle: 'title'}),

    canWrite() {
      return canWriteWiki(this.user, this.project)
    },

    // Шаблоны меняют и удаляют те же, кто закрепляет страницы: лид и админ
    canManageTemplates() {
      return canPinWiki(this.user, this.project)
    },
  },

  watch: {
    pageId: {
      immediate: true,
      handler(id) {
        if (!id) this.pageTitle = null
      },
    },
  },

  methods: {
    ...mapActions(useWikiTreeStore, {loadSection: 'load', upsertPage: 'upsertPage', removePage: 'removePage'}),

    open(id) {
      if (id) this.openPage(id)
      else this.$router.push({ name: 'wiki', params: { key: this.projectKey } })
    },

    openPage(id, editing = false) {
      this.$router.push({ name: editing ? 'wiki-edit' : 'wiki-page', params: { key: this.projectKey, page: id } })
    },

    startCreate({ sectionId, templateId = null }) {
      this.creating = { sectionId, templateId }
    },

    // Новая страница сразу открывается в редакторе
    onCreated(page) {
      this.creating = null
      this.upsertPage(page)
      this.openPage(page.id, true)
    },

    onPublished(page) {
      this.onPageChanged(page)
      this.openPage(page.id)
    },

    onPageChanged(page) {
      this.pageTitle = page.title
      this.upsertPage(page)
    },

    onPageDeleted(id) {
      this.removePage(id)
      this.open(null)
    },
  },
}
</script>

<style scoped>
/* Во всю высоту окна: дерево и страница прокручиваются каждое само по себе */
.wiki {
  display: flex;
  height: calc(100dvh - var(--h-topbar));
  min-height: 0;
}

.wiki__message {
  margin: auto;
  color: var(--fg-muted);
}
</style>
