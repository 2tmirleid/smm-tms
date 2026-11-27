<template>
  <section class="wiki-tree" :style="panelStyle">
    <header class="wiki-tree__head">
      <div class="wiki-tree__title-row">
        <span class="wiki-tree__titles">
          <h2 class="wiki-tree__title">Вики</h2>
          <span class="wiki-tree__subtitle"><UsersIcon/>видят все участники проекта</span>
        </span>
        <DropdownMenu v-if="canWrite" align="right">
          <template #trigger="{ toggle }">
            <button class="wiki-tree__add" type="button" aria-label="Создать" title="Создать" @click="toggle"><PlusIcon/></button>
          </template>
          <button class="dropdown__item" type="button" @click="$emit('create-page', { sectionId: null })"><FileIcon/>Новая страница</button>
          <button class="dropdown__item" type="button" @click="sectionPrompt = { parentId: null }"><BookIcon/>Новый раздел</button>
        </DropdownMenu>
      </div>
      <SearchInput
          ref="search"
          v-model="search"
          small
          hotkey="/"
          placeholder="Поиск по вики"
          @keydown.esc="search = ''"
      />
    </header>

    <div class="wiki-tree__home-wrap">
      <RouterLink
          class="wiki-tree__home"
          :class="{ 'wiki-tree__home--active': selectedPageId === null }"
          :to="{ name: 'wiki', params: { key: projectKey } }"
      >
        <HomeIcon/>Главная вики
      </RouterLink>
    </div>
    <div class="wiki-tree__divider"></div>

    <div
        class="wiki-tree__rows scroll-auto"
        :class="{ 'wiki-tree__rows--drop-root': drop?.key === 'root' }"
        role="tree"
        aria-label="Разделы и страницы вики"
        @dragover="onRootDragOver"
        @drop="onRootDrop"
    >
      <WikiTreeRow
          v-for="row in rows"
          :key="row.key"
          :row="row"
          :selected="row.kind === 'page' && row.page.id === selectedPageId"
          :drop-zone="drop?.key === row.key ? drop.zone : null"
          :dragging="drag?.key === row.key"
          :can-write="canWrite"
          :draggable="canWrite && !filtering"
          @click="onRowClick(row)"
          @toggle="toggleSection(row.section.id)"
          @create-page="$emit('create-page', { sectionId: row.section.id })"
          @create-section="sectionPrompt = { parentId: row.section.id }"
          @rename="sectionPrompt = { section: row.section }"
          @delete="deletingSection = row"
          @dragstart="onDragStart(row, $event)"
          @dragover="onDragOver(row, $event)"
          @drop="onDrop(row, $event)"
          @dragend="endDrag"
      />
      <p v-if="loaded && !rows.length" class="wiki-tree__empty">
        {{ filtering ? 'Ничего не нашли' : 'Страниц пока нет' }}
      </p>
    </div>

    <footer class="wiki-tree__legend" aria-label="Обозначения">
      <span class="wiki-tree__legend-item"><ClockIcon class="wiki-tree__legend-review"/>пора проверить</span>
      <span class="wiki-tree__legend-item"><WarningIcon class="wiki-tree__legend-outdated"/>устарело</span>
      <span class="wiki-tree__legend-spacer"></span>
      <button v-if="canWrite" class="wiki-tree__templates" type="button" @click="$emit('create-page', { sectionId: null })"><TemplateIcon/>Шаблоны</button>
    </footer>

    <ResizeHandle v-bind="panelLimits" @resize="panelWidth = $event" @resize-end="savePanelWidth" @reset="resetPanelWidth"/>

    <NamePromptModal
        v-if="sectionPrompt"
        :title="sectionPrompt.section ? 'Переименовать раздел' : 'Новый раздел'"
        label="Название раздела"
        :initial="sectionPrompt.section?.name ?? ''"
        :submit-label="sectionPrompt.section ? 'Сохранить' : 'Создать'"
        :busy="isBusy"
        @submit="saveSection"
        @close="sectionPrompt = null"
    />

    <ConfirmModal
        v-if="deletingSection"
        title="Удалить раздел?"
        confirm-label="Удалить"
        danger
        :busy="isBusy"
        @confirm="deleteSection"
        @close="deletingSection = null"
    >
      <p>Раздел «{{ deletingSection.section.name }}» исчезнет из дерева.</p>
      <p v-if="deletingSection.count">Его страницы и вложенные разделы не удалятся — они переедут в {{ parentLabel(deletingSection.section) }}.</p>
    </ConfirmModal>
  </section>
</template>

<script>
import {mapActions, mapState} from "pinia";
import {useAuthStore} from "@/stores/auth";
import {useWikiTreeStore} from "@/stores/wikiTree";
import {listWikiPages} from "@/api/wiki";
import {getErrorMessage} from "@/api/http";
import {TOAST} from "@/utils/consts";
import {readStored, writeStored} from "@/utils/storage";
import {subtreeIds} from "@/utils/folders";
import {buildWikiRows} from "@/utils/wiki";
import resizablePanel from "@/mixins/resizablePanel";
import DropdownMenu from "@/components/DropdownMenu.vue";
import ConfirmModal from "@/components/ConfirmModal.vue";
import NamePromptModal from "@/components/NamePromptModal.vue";
import SearchInput from "@/components/SearchInput.vue";
import WikiTreeRow from "@/components/wiki/WikiTreeRow.vue";
import BookIcon from "@/components/Icons/BookIcon.vue";
import ClockIcon from "@/components/Icons/ClockIcon.vue";
import FileIcon from "@/components/Icons/FileIcon.vue";
import HomeIcon from "@/components/Icons/HomeIcon.vue";
import PlusIcon from "@/components/Icons/PlusIcon.vue";
import TemplateIcon from "@/components/Icons/TemplateIcon.vue";
import UsersIcon from "@/components/Icons/UsersIcon.vue";
import WarningIcon from "@/components/Icons/WarningIcon.vue";

const SEARCH_DELAY_MS = 250
const byPosition = (a, b) => a.position - b.position || a.id - b.id

/**
 * Левая панель вики (макеты N1/N2): поиск по названию и тексту, «Главная вики», дерево разделов и страниц.
 * Разделы ведут себя как папки сценариев: вложенность, переименование, перетаскивание — для любого участника
 */
export default {
  name: 'WikiTree',
  components: {
    DropdownMenu, ConfirmModal, NamePromptModal, SearchInput, WikiTreeRow,
    BookIcon, ClockIcon, FileIcon, HomeIcon, PlusIcon, TemplateIcon, UsersIcon, WarningIcon,
  },
  // Ширину тянут за правую границу: уже 300 не помещается легенда, справа оставляем место под страницу
  mixins: [resizablePanel('tms:wiki-tree-width', { min: 300, max: 700, reserve: 800 })],
  emits: ['open', 'create-page'],

  props: {
    projectKey: { type: String, required: true },
    /** Открытая страница; null — главная вики */
    selectedPageId: { type: Number, default: null },
    canWrite: { type: Boolean, default: false },
  },

  data() {
    return {
      search: '',
      /** id найденных страниц; null — поиска нет */
      found: null,
      expanded: new Set(),
      sectionPrompt: null,
      deletingSection: null,
      drag: null,
      drop: null,
      isBusy: false,
    }
  },

  computed: {
    ...mapState(useAuthStore, ['user']),
    ...mapState(useWikiTreeStore, ['sections', 'pages', 'loaded']),

    filtering() {
      return this.found !== null
    },

    rows() {
      const pages = this.filtering ? this.pages.filter((page) => this.found.has(page.id)) : this.pages
      return buildWikiRows({ sections: this.sections, pages, expanded: this.expanded, filtering: this.filtering })
    },

    expandedKey() {
      return `tms:wiki-tree:${this.user.id}:${this.projectKey}`
    },
  },

  watch: {
    projectKey: {
      immediate: true,
      handler() {
        this.search = ''
        this.expanded = new Set(readStored(this.expandedKey, null) ?? [])
      },
    },

    loaded(loaded) {
      // Первое открытие вики: все разделы раскрыты, как в макете
      if (loaded && !readStored(this.expandedKey, null)) this.sections.forEach((section) => this.expanded.add(section.id))
      if (loaded) this.revealSelected()
    },

    selectedPageId() {
      this.revealSelected()
    },

    search(text) {
      clearTimeout(this.searchTimer)
      if (!text.trim()) {
        this.found = null
        return
      }
      this.searchTimer = setTimeout(() => this.runSearch(text.trim()), SEARCH_DELAY_MS)
    },

    // Дерево перечитали (страницу создали, удалили, переименовали) — ищем заново
    pages() {
      if (this.search.trim()) this.runSearch(this.search.trim())
    },
  },

  mounted() {
    document.addEventListener('keydown', this.onGlobalKeydown)
    if (this.loaded) this.revealSelected()
  },

  beforeUnmount() {
    document.removeEventListener('keydown', this.onGlobalKeydown)
    clearTimeout(this.searchTimer)
  },

  methods: {
    ...mapActions(useWikiTreeStore, ['createSection', 'renameSection', 'moveSection', 'movePage']),
    ...mapActions(useWikiTreeStore, {removeSection: 'deleteSection'}),

    async runSearch(text) {
      try {
        const pages = await listWikiPages(this.projectKey, text)
        if (text === this.search.trim()) this.found = new Set(pages.map((page) => page.id))
      } catch (error) {
        this.$toast.error(TOAST.TITLES.WIKI.LOAD_ERROR, getErrorMessage(error))
      }
    },

    onGlobalKeydown(event) {
      const typing = event.target.closest('input, textarea, select, [contenteditable="true"]')
      if (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey) {
        event.preventDefault()
        this.$refs.search.focus()
      }
    },

    onRowClick(row) {
      if (row.kind === 'section') this.toggleSection(row.section.id)
      else this.$emit('open', row.page.id)
    },

    // --- Раскрытие разделов ------------------------------------------------

    toggleSection(id) {
      if (this.expanded.has(id)) this.expanded.delete(id)
      else this.expanded.add(id)
      writeStored(this.expandedKey, [...this.expanded])
    },

    expand(id) {
      if (this.expanded.has(id)) return
      this.expanded.add(id)
      writeStored(this.expandedKey, [...this.expanded])
    },

    // Открытая страница видна в дереве: раскрываем разделы над ней
    revealSelected() {
      const page = this.pages.find((candidate) => candidate.id === this.selectedPageId)
      const parentOf = new Map(this.sections.map((section) => [section.id, section.parentId]))
      for (let id = page?.sectionId ?? null; id !== null && id !== undefined; id = parentOf.get(id)) this.expand(id)
    },

    // --- Разделы -----------------------------------------------------------

    parentLabel(section) {
      const parent = this.sections.find((candidate) => candidate.id === section.parentId)
      return parent ? `раздел «${parent.name}»` : 'корень вики'
    },

    async run(action, successTitle) {
      this.isBusy = true
      try {
        await action()
        if (successTitle) this.$toast.success(successTitle)
        return true
      } catch (error) {
        this.$toast.error(TOAST.TITLES.WIKI.ACTION_ERROR, getErrorMessage(error))
        return false
      } finally {
        this.isBusy = false
      }
    },

    async saveSection(name) {
      const { section, parentId } = this.sectionPrompt
      const done = await this.run(async () => {
        if (section) {
          await this.renameSection(section.id, name)
        } else {
          await this.createSection(name, parentId)
          if (parentId !== null) this.expand(parentId)
        }
      })
      if (done) this.sectionPrompt = null
    },

    async deleteSection() {
      const done = await this.run(() => this.removeSection(this.deletingSection.section.id), TOAST.TITLES.WIKI.SECTION_DELETED)
      if (done) this.deletingSection = null
    },

    // --- Перетаскивание: как в дереве сценариев, но по одной строке ----------

    onDragStart(row, event) {
      this.drag = row
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', row.key) // без данных Firefox не начинает перетаскивание
    },

    /** Страницы — между страницами или в раздел, разделы — между разделами или внутрь (кроме своих потомков) */
    dropZoneFor(row, event) {
      const drag = this.drag
      if (!drag || drag.key === row.key) return null
      const rect = event.currentTarget.getBoundingClientRect()
      const y = (event.clientY - rect.top) / rect.height

      if (row.kind === 'section') {
        if (drag.kind === 'page') return 'inside'
        if (subtreeIds(this.sections, drag.section.id).includes(row.section.id)) return null
        return y < 0.25 ? 'before' : y > 0.75 ? 'after' : 'inside'
      }
      if (drag.kind === 'section') return null
      return y < 0.5 ? 'before' : 'after'
    },

    onDragOver(row, event) {
      const zone = this.dropZoneFor(row, event)
      event.stopPropagation()
      if (!zone) {
        this.drop = null
        return
      }
      event.preventDefault()
      this.drop = { key: row.key, zone }
    },

    onDrop(row, event) {
      event.preventDefault()
      event.stopPropagation()
      const { drag, drop } = this
      this.endDrag()
      if (drag && drop?.key === row.key) this.moveTo(drag, row, drop.zone)
    },

    // Пустое место под строками — корень вики
    onRootDragOver(event) {
      if (!this.drag) return
      event.preventDefault()
      this.drop = { key: 'root', zone: 'inside' }
    },

    onRootDrop(event) {
      event.preventDefault()
      const drag = this.drag
      this.endDrag()
      if (drag) this.moveTo(drag, null, 'inside')
    },

    endDrag() {
      this.drag = null
      this.drop = null
    },

    /** target — строка, рядом с которой или внутрь которой бросили; null — корень */
    async moveTo(drag, target, zone) {
      const inside = zone === 'inside'
      const offset = zone === 'after' ? 1 : 0

      await this.run(async () => {
        if (drag.kind === 'page') {
          const id = drag.page.id
          const sectionId = inside ? (target?.section.id ?? null) : target.page.sectionId
          const siblings = this.pages.filter((page) => page.sectionId === sectionId && page.id !== id).sort(byPosition)
          const position = inside ? siblings.length : siblings.findIndex((page) => page.id === target.page.id) + offset
          await this.movePage(id, sectionId, position)
        } else {
          const id = drag.section.id
          const parentId = inside ? (target?.section.id ?? null) : target.section.parentId
          const siblings = this.sections.filter((section) => section.parentId === parentId && section.id !== id).sort(byPosition)
          const position = inside ? siblings.length : siblings.findIndex((section) => section.id === target.section.id) + offset
          await this.moveSection(id, parentId, position)
        }
        if (inside && target) this.expand(target.section.id)
      })
    },
  },
}
</script>

<style scoped>
/* Размеры и цвета — из макета N1 */
.wiki-tree {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: 340px;
  min-height: 0;
  border-right: 1px solid var(--border);
  background: var(--wiki-tree-bg);
}

.wiki-tree__head {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 18px 12px;
}

.wiki-tree__title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.wiki-tree__titles {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.wiki-tree__title {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  letter-spacing: -.01em;
}

.wiki-tree__subtitle {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--fg-muted);
}

.wiki-tree__subtitle svg {
  width: 12px;
  height: 12px;
  color: var(--fg-icon);
}

.wiki-tree__add {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: var(--r-md);
  background: var(--brand-fill);
  color: var(--fg-on-accent);
  cursor: pointer;
}

.wiki-tree__add:hover {
  background: var(--brand);
}

.wiki-tree__add svg {
  width: 16px;
  height: 16px;
  stroke-width: 2;
}

.wiki-tree__home-wrap {
  padding-bottom: 6px;
}

.wiki-tree__home {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 34px;
  padding: 0 16px 0 14px;
  font-size: var(--text-sm);
  color: var(--fg);
  text-decoration: none;
}

.wiki-tree__home:hover {
  background: var(--bg-muted);
  color: var(--fg);
}

.wiki-tree__home svg {
  width: 16px;
  height: 16px;
  color: var(--fg-muted);
}

.wiki-tree__home--active,
.wiki-tree__home--active:hover {
  background: var(--brand-soft);
  box-shadow: inset 2px 0 0 var(--brand-fill);
  font-weight: 500;
}

.wiki-tree__home--active svg {
  color: var(--brand-fill);
}

.wiki-tree__divider {
  height: 1px;
  margin: 0 18px 6px;
  background: var(--border-soft);
}

.wiki-tree__rows {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-bottom: 12px;
}

.wiki-tree__rows--drop-root {
  box-shadow: inset 0 0 0 1px var(--brand-line);
}

.wiki-tree__empty {
  margin: 24px 18px;
  font-size: var(--text-xs);
  color: var(--fg-muted);
}

.wiki-tree__legend {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 14px;
  padding: 10px 18px;
  border-top: 1px solid var(--border-soft);
  font-size: 12px;
  color: var(--fg-muted);
  white-space: nowrap;
}

.wiki-tree__legend-item {
  display: flex;
  align-items: center;
  gap: 5px;
}

.wiki-tree__legend-item svg {
  width: 13px;
  height: 13px;
}

.wiki-tree__legend-spacer {
  flex: 1;
}

.wiki-tree__templates {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: var(--fg-muted);
  cursor: pointer;
}

.wiki-tree__templates:hover {
  color: var(--brand-fill);
}

.wiki-tree__templates svg {
  width: 14px;
  height: 14px;
  color: var(--fg-icon);
}

.wiki-tree__legend-review { color: var(--run-blocked); }
.wiki-tree__legend-outdated { color: var(--run-failed); }
</style>
