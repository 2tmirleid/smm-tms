<template>
  <BaseModal title="Новая страница" :width="1280" :height="820" bare @close="$emit('close')">
    <template #actions>
      <SearchInput v-model="search" class="gallery__search" small placeholder="Найти шаблон"/>
    </template>

    <div class="gallery">
      <div class="gallery__left">
        <div class="chips">
          <button
              v-for="chip in chips"
              :key="chip.id"
              class="chips__chip"
              :class="{ 'chips__chip--active': chip.id === filter }"
              type="button"
              @click="filter = chip.id"
          >
            {{ chip.label }}<span class="chips__count">{{ chip.count }}</span>
          </button>
        </div>

        <div class="cards">
          <button v-if="!search.trim()" class="card" :class="{ 'card--selected': templateId === null }" type="button" @click="select(null)">
            <span class="card__head"><span class="card__icon"><FileIcon/></span><span class="card__name">Пустая страница</span></span>
            <span class="card__text">Начать с чистого листа</span>
          </button>
          <div
              v-for="template in shownTemplates"
              :key="template.id"
              class="card"
              :class="{ 'card--selected': templateId === template.id }"
              role="button"
              tabindex="0"
              @click="select(template.id)"
              @keydown.enter.prevent="select(template.id)"
          >
            <span class="card__head">
              <span class="card__icon"><WikiTemplateIcon :icon="template.icon"/></span>
              <span class="card__name">{{ template.name }}</span>
              <DropdownMenu v-if="canManageTemplates" align="right">
                <template #trigger="{ toggle, open }">
                  <button class="card__more" :class="{ 'card__more--open': open }" type="button" aria-label="Действия с шаблоном" @click.stop="toggle"><MoreIcon/></button>
                </template>
                <button class="dropdown__item" type="button" @click="editing = template"><PencilIcon/>Изменить</button>
                <button class="dropdown__item dropdown__item--danger" type="button" @click="deleting = template"><TrashIcon/>Удалить</button>
              </DropdownMenu>
            </span>
            <span v-if="template.description" class="card__text">{{ template.description }}</span>
            <span class="card__usage">{{ usageLabel(template.usageCount) }}</span>
          </div>
        </div>
        <p v-if="!templates.length" class="gallery__note">
          Шаблонов пока нет. Лид проекта может сделать шаблон из любой страницы: «⋯» на странице → «Сделать шаблоном».
        </p>
        <p v-else-if="!shownTemplates.length" class="gallery__note">Ничего не нашли</p>
      </div>

      <div class="preview">
        <span class="preview__label">Предпросмотр шаблона</span>
        <template v-if="preview">
          <h3 class="preview__title">{{ preview.pageTitle }}</h3>
          <WikiContent :key="preview.id" :project-key="projectKey" :doc="preview.content" :attachments="preview.attachments"/>
        </template>
        <p v-else-if="templateId === null" class="preview__empty">Пустая страница — текст напишете в редакторе</p>
        <p v-else class="preview__empty">Загружаем…</p>
      </div>
    </div>

    <form :id="formId" class="footer" novalidate @submit.prevent="submit">
      <label class="footer__field">
        <span class="footer__label">Название</span>
        <input ref="title" v-model="title" class="field footer__input" maxlength="255" placeholder="Например, «ci-stand: инструкция»" @input="titleTouched = true">
      </label>
      <label class="footer__field">
        <span class="footer__label">Раздел</span>
        <SelectField v-model="sectionId" :options="sectionOptions" aria-label="Раздел"/>
      </label>
      <label class="footer__field">
        <span class="footer__label">Перепроверять</span>
        <SelectField v-model="reviewIntervalMonths" :options="REVIEW_INTERVALS" aria-label="Перепроверять"/>
      </label>
      <span class="footer__actions">
        <button class="btn" type="button" @click="$emit('close')">Отмена</button>
        <button class="btn-primary" type="submit" :disabled="isSaving || !title.trim()"><CheckSmallIcon/>Создать страницу</button>
      </span>
    </form>

    <WikiTemplateFormModal
        v-if="editing"
        title="Изменить шаблон"
        :initial="editing"
        :busy="isBusy"
        @submit="saveTemplate"
        @close="editing = null"
    />
    <ConfirmModal v-if="deleting" title="Удалить шаблон?" confirm-label="Удалить" danger :busy="isBusy" @confirm="removeTemplate" @close="deleting = null">
      <p>Шаблон «{{ deleting.name }}» пропадёт из галереи. Страницы, созданные по нему, останутся.</p>
    </ConfirmModal>
  </BaseModal>
</template>

<script>
import {mapActions, mapState} from "pinia";
import {useAuthStore} from "@/stores/auth";
import {useWikiTreeStore} from "@/stores/wikiTree";
import {createWikiPage, deleteWikiTemplate, getWikiTemplate, updateWikiTemplate} from "@/api/wiki";
import {getErrorMessage} from "@/api/http";
import {TOAST} from "@/utils/consts";
import {REVIEW_INTERVALS, sectionOptions, usageLabel} from "@/utils/wiki";
import BaseModal from "@/components/BaseModal.vue";
import ConfirmModal from "@/components/ConfirmModal.vue";
import DropdownMenu from "@/components/DropdownMenu.vue";
import SearchInput from "@/components/SearchInput.vue";
import SelectField from "@/components/SelectField.vue";
import WikiContent from "@/components/wiki/WikiContent.vue";
import WikiTemplateFormModal from "@/components/wiki/WikiTemplateFormModal.vue";
import WikiTemplateIcon from "@/components/wiki/WikiTemplateIcon.vue";
import CheckSmallIcon from "@/components/Icons/CheckSmallIcon.vue";
import FileIcon from "@/components/Icons/FileIcon.vue";
import MoreIcon from "@/components/Icons/MoreIcon.vue";
import PencilIcon from "@/components/Icons/PencilIcon.vue";
import TrashIcon from "@/components/Icons/TrashIcon.vue";

const DEFAULT_REVIEW_MONTHS = 3
const FILTERS = Object.freeze({ all: 'Все', team: 'Команды', mine: 'Мои' })
let seq = 0

/**
 * «Новая страница» (макет N4): пустая или по шаблону — галерея с поиском, предпросмотр выбранного,
 * внизу название, раздел и срок перепроверки. Страница создаётся черновиком и сразу открывается в редакторе.
 * Лиду и админу в карточках шаблонов — «Изменить» и «Удалить»
 */
export default {
  name: 'NewWikiPageModal',
  components: {
    BaseModal, ConfirmModal, DropdownMenu, SearchInput, SelectField, WikiContent, WikiTemplateFormModal, WikiTemplateIcon,
    CheckSmallIcon, FileIcon, MoreIcon, PencilIcon, TrashIcon,
  },
  emits: ['created', 'close'],

  props: {
    projectKey: { type: String, required: true },
    /** Раздел, из которого создают; null — корень */
    initialSectionId: { type: Number, default: null },
    /** Шаблон, выбранный заранее («Создать по шаблону» на главной) */
    initialTemplateId: { type: Number, default: null },
    canManageTemplates: { type: Boolean, default: false },
  },

  data() {
    return {
      search: '',
      filter: 'all',
      templateId: null,
      /** Загруженные шаблоны с текстом: id → шаблон */
      details: {},
      title: '',
      titleTouched: false,
      sectionId: this.initialSectionId,
      reviewIntervalMonths: DEFAULT_REVIEW_MONTHS,
      editing: null,
      deleting: null,
      isSaving: false,
      isBusy: false,
      formId: `wiki-page-${++seq}`,
      REVIEW_INTERVALS,
    }
  },

  computed: {
    ...mapState(useAuthStore, ['user']),
    ...mapState(useWikiTreeStore, ['sections', 'templates']),

    sectionOptions() {
      return sectionOptions(this.sections)
    },

    chips() {
      const mine = this.templates.filter(this.isMine).length
      return Object.entries(FILTERS).map(([id, label]) => ({
        id, label, count: { all: this.templates.length, team: this.templates.length - mine, mine }[id],
      }))
    },

    shownTemplates() {
      const text = this.search.trim().toLowerCase()
      return this.templates.filter((template) => (this.filter === 'all' || (this.filter === 'mine') === this.isMine(template))
          && (!text || `${template.name} ${template.description ?? ''}`.toLowerCase().includes(text)))
    },

    preview() {
      return this.templateId === null ? null : this.details[this.templateId] ?? null
    },
  },

  mounted() {
    if (this.initialTemplateId) this.select(this.initialTemplateId)
    this.$refs.title.focus()
  },

  methods: {
    ...mapActions(useWikiTreeStore, ['reloadTemplates']),
    usageLabel,

    // «Мои» — сделанные мной, «Команды» — остальные
    isMine(template) {
      return template.createdBy?.id === this.user.id
    },

    // Шаблон подставляет название и срок перепроверки, пока название не трогали руками
    async select(id) {
      this.templateId = id
      if (id === null) return
      const template = this.templates.find((candidate) => candidate.id === id)
      if (template) this.applyDefaults(template)
      if (this.details[id]) return
      try {
        this.details = { ...this.details, [id]: await getWikiTemplate(this.projectKey, id) }
      } catch (error) {
        this.$toast.error(TOAST.TITLES.WIKI.LOAD_ERROR, getErrorMessage(error))
      }
    },

    applyDefaults(template) {
      if (!this.titleTouched) this.title = template.pageTitle
      this.reviewIntervalMonths = template.reviewIntervalMonths
    },

    async submit() {
      if (!this.title.trim() || this.isSaving) return
      this.isSaving = true
      try {
        const page = await createWikiPage(this.projectKey, {
          title: this.title.trim(),
          sectionId: this.sectionId,
          reviewIntervalMonths: this.reviewIntervalMonths,
          templateId: this.templateId,
        })
        this.$toast.success(TOAST.TITLES.WIKI.PAGE_CREATED)
        if (this.templateId) this.reloadTemplates()
        this.$emit('created', page)
      } catch (error) {
        this.$toast.error(TOAST.TITLES.WIKI.SAVE_ERROR, getErrorMessage(error))
      } finally {
        this.isSaving = false
      }
    },

    async run(action, successTitle) {
      this.isBusy = true
      try {
        await action()
        this.$toast.success(successTitle)
        return true
      } catch (error) {
        this.$toast.error(TOAST.TITLES.WIKI.ACTION_ERROR, getErrorMessage(error))
        return false
      } finally {
        this.isBusy = false
      }
    },

    async saveTemplate(fields) {
      const id = this.editing.id
      const done = await this.run(async () => {
        const template = await updateWikiTemplate(this.projectKey, id, fields)
        this.details = { ...this.details, [id]: template }
        await this.reloadTemplates()
      }, TOAST.TITLES.WIKI.TEMPLATE_SAVED)
      if (done) this.editing = null
    },

    async removeTemplate() {
      const id = this.deleting.id
      const done = await this.run(async () => {
        await deleteWikiTemplate(this.projectKey, id)
        await this.reloadTemplates()
        if (this.templateId === id) this.templateId = null
      }, TOAST.TITLES.WIKI.TEMPLATE_DELETED)
      if (done) this.deleting = null
    },
  },
}
</script>

<style scoped>
/* Размеры и цвета — из макета N4 */
.gallery__search {
  width: 260px;
}

.gallery {
  display: flex;
  flex: 1;
  gap: 24px;
  min-height: 0;
  padding: 24px 28px;
  background: var(--bg-muted);
}

/* Запас 2px со всех сторон: иначе прокрутка обрезает обводку выбранной карточки */
.gallery__left {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 12px;
  width: 520px;
  min-height: 0;
  margin: -2px;
  padding: 2px;
  overflow-y: auto;
}

.gallery__note {
  margin: 0;
  font-size: var(--text-xs);
  line-height: 1.5;
  color: var(--fg-muted);
}

.chips {
  display: flex;
  gap: 6px;
}

.chips__chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 10px;
  border: 0;
  border-radius: 13px;
  background: var(--bg);
  box-shadow: inset 0 0 0 1px var(--border);
  font: inherit;
  font-size: 12.5px;
  white-space: nowrap;
  color: var(--fg-label);
  cursor: pointer;
}

.chips__chip--active {
  background: var(--brand-soft);
  box-shadow: none;
  font-weight: 500;
  color: var(--brand-fill);
}

.chips__count {
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  opacity: .75;
}

.cards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 14px;
  border: 0;
  border-radius: 8px;
  background: var(--bg);
  box-shadow: inset 0 0 0 1px var(--border);
  font: inherit;
  text-align: left;
  color: var(--fg);
  cursor: pointer;
}

.card:hover {
  box-shadow: inset 0 0 0 1px var(--border-dashed);
}

.card--selected,
.card--selected:hover {
  background: #FBFBFE;
  box-shadow: 0 0 0 2px var(--brand-fill);
}

.card__head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.card__icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 7px;
  background: var(--bg-code);
  color: var(--fg-secondary);
}

.card--selected .card__icon {
  background: var(--brand-soft);
  color: var(--brand-fill);
}

.card__icon svg {
  width: 16px;
  height: 16px;
}

.card__name {
  flex: 1;
  min-width: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: 1.35;
}

.card__more {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--r-ctrl);
  background: none;
  color: var(--fg-icon);
  cursor: pointer;
  visibility: hidden;
}

.card:hover .card__more,
.card__more--open {
  visibility: visible;
}

.card__more:hover,
.card__more--open {
  background: var(--bg-selected);
  color: var(--fg);
}

.card__more svg {
  width: 16px;
  height: 16px;
}

.card__text {
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--fg-secondary);
}

.card__usage {
  font-size: 11.5px;
  color: var(--st-draft);
}

.preview {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  padding: 24px 28px;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
}

.preview__label {
  font-size: 11.5px;
  letter-spacing: .05em;
  text-transform: uppercase;
  color: var(--fg-icon);
}

.preview__title {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  letter-spacing: -.015em;
}

.preview__empty {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--fg-muted);
}

.footer {
  display: grid;
  flex-shrink: 0;
  grid-template-columns: minmax(0, 1.4fr) 1fr 1fr auto;
  gap: 16px;
  align-items: end;
  padding: 16px 28px;
  border-top: 1px solid var(--border);
}

.footer__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.footer__label {
  font-size: 12.5px;
  color: var(--fg-secondary);
}

.footer__input {
  height: 38px;
}

.footer__actions {
  display: flex;
  gap: 8px;
}

.footer__actions .btn,
.footer__actions .btn-primary {
  height: 34px;
  font-size: var(--text-xs);
}
</style>
