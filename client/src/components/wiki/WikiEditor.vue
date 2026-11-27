<template>
  <div class="editor-page">
    <div v-if="!page || !editor" class="editor-page__message">{{ loadError ?? 'Загружаем редактор…' }}</div>

    <template v-else>
      <div class="bar">
        <WikiToolbar :editor="editor" :tms="canInsertTms" @link="openLinkPrompt" @image="$refs.imageInput.click()" @tms="(type) => picker = { type }"/>
        <span class="bar__spacer"></span>
        <span class="bar__saved" :class="{ 'bar__saved--error': saveError }">
          <CheckSmallIcon v-if="savedAt && !saveError"/>{{ saveLabel }}
        </span>
        <button class="btn" type="button" :disabled="isPublishing" @click="cancel">Отмена</button>
        <button class="btn-primary" type="button" :disabled="isPublishing || !title.trim()" @click="publish"><CheckSmallIcon/>Опубликовать</button>
      </div>

      <div class="body">
        <div class="body__scroll">
          <article class="article">
            <div class="crumbs"><BookIcon/>Вики<template v-for="name in sectionPath" :key="name"><span class="crumbs__sep">›</span>{{ name }}</template></div>
            <textarea
                ref="title"
                v-model="title"
                class="article__title"
                rows="1"
                maxlength="255"
                placeholder="Название страницы"
                @input="fitTitle"
                @keydown.enter.prevent="editor.commands.focus('start')"
            ></textarea>
            <div class="article__divider"></div>
            <EditorContent class="wiki-doc article__doc" :editor="editor"/>
          </article>
        </div>

        <aside class="params">
          <h2 class="params__title">Параметры страницы</h2>
          <label class="params__field">
            <span class="params__label">Раздел</span>
            <SelectField v-model="sectionId" :options="sectionOptions" aria-label="Раздел"/>
          </label>
          <label class="params__field">
            <span class="params__label">Владелец</span>
            <SelectField v-model="ownerId" :options="ownerOptions" placeholder="Без владельца" aria-label="Владелец"/>
          </label>
          <label class="params__field">
            <span class="params__label">Перепроверять актуальность</span>
            <SelectField v-model="reviewIntervalMonths" :options="REVIEW_INTERVALS" aria-label="Перепроверять актуальность"/>
            <span class="params__hint">Когда срок выйдет, страница станет «Пора проверить» — на главной вики и в дереве.</span>
          </label>
          <div class="params__field">
            <span class="params__label">Метки</span>
            <span class="tags">
              <span v-for="tag in tags" :key="tag" class="tags__tag">{{ tag }}<button class="tags__remove" type="button" :aria-label="`Убрать «${tag}»`" @click="removeTag(tag)"><XIcon/></button></span>
              <input
                  v-if="isAddingTag"
                  ref="tagInput"
                  v-model="tagDraft"
                  class="tags__input"
                  maxlength="50"
                  placeholder="метка"
                  @keydown.enter.prevent="addTag"
                  @keydown.esc="isAddingTag = false"
                  @blur="addTag"
              >
              <button v-else class="tags__add" type="button" @click="startTag">+ метка</button>
            </span>
          </div>
          <label class="params__field">
            <span class="params__label">Что изменилось (для истории)</span>
            <textarea v-model="changeNote" class="field params__note" rows="3" maxlength="500" placeholder="Например: добавил раздел про отрицательные суммы"></textarea>
          </label>
          <label v-if="watchers" class="params__notify">
            <input v-model="notifyWatchers" type="checkbox">
            Уведомить отслеживающих ({{ watchers }})
          </label>
        </aside>
      </div>
    </template>

    <input ref="imageInput" type="file" accept="image/*" hidden @change="onImagePicked">

    <TmsPickerModal v-if="picker" :project-key="projectKey" :type="picker.type" @pick="insertElement" @close="picker = null"/>

    <NamePromptModal
        v-if="linkPrompt"
        title="Ссылка"
        label="Адрес"
        :initial="linkPrompt.href"
        :maxlength="2000"
        submit-label="Готово"
        @submit="applyLink"
        @close="linkPrompt = null"
    />

    <ConfirmModal v-if="isCancelling" title="Отменить правку?" confirm-label="Отменить правку" danger @confirm="discard" @close="isCancelling = false">
      <p>Неопубликованные изменения удалятся, страница останется как была.</p>
    </ConfirmModal>
  </div>
</template>

<script>
import {Editor, EditorContent} from "@tiptap/vue-3";
import {mapState} from "pinia";
import {useWikiTreeStore} from "@/stores/wikiTree";
import {discardWikiDraft, getWikiPage, publishWikiPage, saveWikiDraft, uploadWikiAttachment} from "@/api/wiki";
import {getErrorMessage} from "@/api/http";
import {TOAST} from "@/utils/consts";
import {timeShort} from "@/utils/date";
import {folderPath} from "@/utils/folders";
import {fullName} from "@/utils/user";
import {REVIEW_INTERVALS, sectionOptions} from "@/utils/wiki";
import {canOpenTms, wikiContext} from "@/components/wiki/editor/context";
import {getWatch} from "@/api/notifications";
import {wikiExtensions} from "@/components/wiki/editor/extensions";
import ConfirmModal from "@/components/ConfirmModal.vue";
import NamePromptModal from "@/components/NamePromptModal.vue";
import SelectField from "@/components/SelectField.vue";
import TmsPickerModal from "@/components/wiki/editor/TmsPickerModal.vue";
import WikiToolbar from "@/components/wiki/editor/WikiToolbar.vue";
import BookIcon from "@/components/Icons/BookIcon.vue";
import CheckSmallIcon from "@/components/Icons/CheckSmallIcon.vue";
import XIcon from "@/components/Icons/XIcon.vue";

// Сохраняем черновик, когда правка затихла на столько
const AUTOSAVE_DELAY_MS = 1500
const INLINE_NODES = new Set(['tmsDefect', 'tmsScenario'])

/**
 * Редактор страницы вики (макет N3): тулбар, меню по «/», элементы TMS, параметры страницы справа.
 * Всё набранное само сохраняется в черновик; «Опубликовать» делает из него новую версию, «Отмена» — выбрасывает
 */
export default {
  name: 'WikiEditor',
  components: {
    EditorContent, ConfirmModal, NamePromptModal, SelectField, TmsPickerModal, WikiToolbar, BookIcon, CheckSmallIcon, XIcon,
  },
  emits: ['published', 'cancelled', 'changed'],

  provide() {
    return { wikiContext: wikiContext(this) }
  },

  props: {
    projectKey: { type: String, required: true },
    pageId: { type: Number, required: true },
    /** Участники проекта — кандидаты во владельцы */
    members: { type: Array, required: true },
  },

  data() {
    return {
      page: null,
      loadError: null,
      editor: null,
      title: '',
      sectionId: null,
      ownerId: null,
      reviewIntervalMonths: null,
      tags: [],
      changeNote: '',
      /** Отслеживающие получат уведомление о новой версии (макет N3) */
      notifyWatchers: true,
      watchers: 0,
      attachments: [],
      savedAt: null,
      saveError: false,
      isPublishing: false,
      isCancelling: false,
      isAddingTag: false,
      tagDraft: '',
      picker: null,
      linkPrompt: null,
      REVIEW_INTERVALS,
    }
  },

  computed: {
    // Элементы TMS выбирают в разделах проекта — «Участнику», у которого только вики, вставлять их нечем
    canInsertTms() {
      return canOpenTms(this.projectKey)
    },

    ...mapState(useWikiTreeStore, ['sections']),

    sectionOptions() {
      return sectionOptions(this.sections)
    },

    sectionPath() {
      return folderPath(this.sections, this.sectionId)
    },

    // Участники проекта; нынешний владелец — даже если не участник (страницу создал админ системы)
    ownerOptions() {
      const users = this.members.map((member) => member.user)
      const owner = this.page?.owner
      if (owner && !users.some((user) => user.id === owner.id)) users.unshift(owner)
      return users.map((user) => ({ value: user.id, label: fullName(user), user }))
    },

    saveLabel() {
      if (this.saveError) return 'черновик не сохранился — повторим при следующей правке'
      return this.savedAt ? `черновик сохранён в ${timeShort(this.savedAt)}` : 'изменений пока нет'
    },

  },

  watch: {
    sectionId: 'scheduleSave',
    ownerId: 'scheduleSave',
    reviewIntervalMonths: 'scheduleSave',
    tags: { handler: 'scheduleSave', deep: true },
    title: 'scheduleSave',
  },

  async created() {
    try {
      const page = await getWikiPage(this.projectKey, this.pageId)
      if (!page.canEdit) {
        this.loadError = 'Править страницу могут её автор, владелец, лид проекта и администратор'
        return
      }
      this.start(page)
      // Сколько отслеживает — для «Уведомить отслеживающих (N)»; не узнали — галочку просто не показываем
      getWatch(this.projectKey, 'wiki-pages', this.pageId).then(({ watchers }) => { this.watchers = watchers }, () => {})
    } catch (error) {
      this.loadError = getErrorMessage(error)
    }
  },

  beforeUnmount() {
    // Ушли, не дождавшись автосохранения, — сохраняем сразу
    if (this.saveTimer) this.saveDraft()
    clearTimeout(this.saveTimer)
    this.editor?.destroy()
  },

  methods: {
    // Продолжаем черновик, если он есть, иначе правим опубликованное
    start(page) {
      const source = page.draft ?? page
      this.page = page
      this.$emit('changed', page)
      this.attachments = page.attachments
      this.title = source.title
      this.sectionId = source.sectionId
      this.ownerId = source.ownerId ?? page.owner?.id ?? null
      this.reviewIntervalMonths = source.reviewIntervalMonths
      this.tags = [...source.tags]
      this.savedAt = page.draft?.savedAt ?? null
      this.editor = new Editor({
        extensions: wikiExtensions({ editable: true, onSlashSelect: this.onSlashSelect, tmsElements: this.canInsertTms }),
        content: source.content,
        editorProps: { handlePaste: this.handleFiles, handleDrop: this.handleFiles },
        onUpdate: () => this.scheduleSave(),
      })
      // Изменения из start — не правка пользователя
      this.$nextTick(() => {
        clearTimeout(this.saveTimer)
        this.saveTimer = null
        requestAnimationFrame(this.fitTitle)
      })
    },

    // Что уходит в черновик и в публикацию
    fields() {
      return {
        title: this.title.trim(),
        content: this.editor.getJSON(),
        sectionId: this.sectionId,
        ownerId: this.ownerId,
        reviewIntervalMonths: this.reviewIntervalMonths,
        tags: this.tags,
      }
    },

    // Высота поля — по тексту, чтобы длинное название переносилось, как на странице
    fitTitle() {
      const input = this.$refs.title
      if (!input?.scrollHeight) return
      input.style.height = 'auto'
      input.style.height = `${input.scrollHeight}px`
    },

    // --- Черновик и публикация -----------------------------------------------

    scheduleSave() {
      if (!this.editor) return
      clearTimeout(this.saveTimer)
      this.saveTimer = setTimeout(() => this.saveDraft(), AUTOSAVE_DELAY_MS)
    },

    async saveDraft() {
      clearTimeout(this.saveTimer)
      this.saveTimer = null
      try {
        const { draftSavedAt } = await saveWikiDraft(this.projectKey, this.pageId, this.fields())
        this.savedAt = draftSavedAt
        this.saveError = false
      } catch {
        this.saveError = true
      }
    },

    async publish() {
      clearTimeout(this.saveTimer)
      this.saveTimer = null
      this.isPublishing = true
      try {
        const page = await publishWikiPage(this.projectKey, this.pageId, { ...this.fields(), changeNote: this.changeNote.trim() || null, notifyWatchers: this.notifyWatchers })
        this.$toast.success(TOAST.TITLES.WIKI.PUBLISHED)
        this.$emit('published', page)
      } catch (error) {
        this.$toast.error(TOAST.TITLES.WIKI.SAVE_ERROR, getErrorMessage(error))
      } finally {
        this.isPublishing = false
      }
    },

    // Черновика нет — просто уходим; есть — спрашиваем, выбросить ли его
    cancel() {
      if (this.savedAt || this.saveTimer) this.isCancelling = true
      else this.$emit('cancelled')
    },

    async discard() {
      clearTimeout(this.saveTimer)
      this.saveTimer = null
      try {
        await discardWikiDraft(this.projectKey, this.pageId)
        this.$emit('cancelled')
      } catch (error) {
        this.$toast.error(TOAST.TITLES.WIKI.ACTION_ERROR, getErrorMessage(error))
      }
    },

    // --- Метки ---------------------------------------------------------------

    startTag() {
      this.isAddingTag = true
      this.$nextTick(() => this.$refs.tagInput.focus())
    },

    addTag() {
      const tag = this.tagDraft.trim().replace(/\s+/g, ' ').toLowerCase()
      if (tag && !this.tags.includes(tag)) this.tags.push(tag)
      this.tagDraft = ''
      this.isAddingTag = false
    },

    removeTag(tag) {
      this.tags = this.tags.filter((candidate) => candidate !== tag)
    },

    // --- Вставка -------------------------------------------------------------

    /** Пункт меню «/»: блок — сразу, элемент TMS и картинка — после выбора */
    onSlashSelect(editor, range, item) {
      const chain = editor.chain().focus().deleteRange(range)
      if (item.group === 'tms') {
        chain.run()
        this.picker = { type: item.type }
      } else if (item.image) {
        chain.run()
        this.$refs.imageInput.click()
      } else {
        item.run(chain).run()
      }
    },

    insertElement({ node, attrs }) {
      this.picker = null
      if (INLINE_NODES.has(node)) this.editor.chain().focus().insertContent([{ type: node, attrs }, { type: 'text', text: ' ' }]).run()
      else this.insertBlock({ type: node, attrs })
    },

    // Блок в пустом абзаце встаёт на его место — иначе над блоком остаётся пустая строка
    insertBlock(content) {
      const { $from, empty } = this.editor.state.selection
      const parent = $from.parent
      const inEmptyParagraph = empty && parent.type.name === 'paragraph' && !parent.content.size && $from.depth === 1
      const chain = this.editor.chain().focus()
      if (inEmptyParagraph) chain.insertContentAt({ from: $from.before(), to: $from.after() }, content).run()
      else chain.insertContent(content).run()
    },

    openLinkPrompt() {
      this.linkPrompt = { href: this.editor.getAttributes('link').href ?? '' }
    },

    // Пустой адрес снимает ссылку; без выделения вставляем сам адрес как текст ссылки
    applyLink(href) {
      this.linkPrompt = null
      const chain = this.editor.chain().focus().extendMarkRange('link')
      if (!href.trim()) chain.unsetLink().run()
      else if (this.editor.state.selection.empty && !this.editor.isActive('link')) chain.insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run()
      else chain.setLink({ href }).run()
    },

    onImagePicked(event) {
      const [file] = event.target.files
      event.target.value = ''
      if (file) this.insertImages([file])
    },

    // Скриншот из буфера или перетащенный файл-картинка — сразу во вложения и в текст
    handleFiles(view, event) {
      const files = [...(event.clipboardData ?? event.dataTransfer)?.files ?? []].filter((file) => file.type.startsWith('image/'))
      if (!files.length) return false
      event.preventDefault()
      this.insertImages(files)
      return true
    },

    async insertImages(files) {
      for (const file of files) {
        try {
          const attachment = await uploadWikiAttachment(this.projectKey, this.pageId, file)
          this.attachments.push(attachment)
          this.insertBlock({ type: 'wikiImage', attrs: { attachmentId: attachment.id, alt: attachment.fileName } })
        } catch (error) {
          this.$toast.error(TOAST.TITLES.WIKI.UPLOAD_ERROR, getErrorMessage(error))
        }
      }
    },
  },
}
</script>

<style scoped>
/* Размеры и цвета — из макета N3 */
.editor-page {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.editor-page__message {
  margin: auto;
  color: var(--fg-muted);
}

.bar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 8px;
  height: 52px;
  padding: 0 20px;
  border-bottom: 1px solid var(--border);
  background: var(--bg);
}

.bar__spacer {
  flex: 1;
}

.bar__saved {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-right: 12px;
  font-size: 12.5px;
  white-space: nowrap;
  color: var(--fg-icon);
}

.bar__saved svg {
  width: 14px;
  height: 14px;
  color: var(--st-active);
}

.bar__saved--error {
  color: var(--run-failed-fg);
}

.bar .btn,
.bar .btn-primary {
  height: 34px;
  font-size: var(--text-xs);
}

.body {
  display: flex;
  flex: 1;
  min-height: 0;
}

/* align-items: flex-start — иначе статья растягивается на высоту окна и теряет отступ снизу */
.body__scroll {
  display: flex;
  flex: 1;
  align-items: flex-start;
  justify-content: center;
  min-width: 0;
  padding: 32px 40px 0;
  overflow-y: auto;
}

.article {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 780px;
  min-width: 0;
  padding-bottom: 120px;
}

.crumbs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--fg-muted);
}

.crumbs svg {
  width: 14px;
  height: 14px;
  color: var(--fg-icon);
}

.crumbs__sep {
  color: var(--st-idle-dot);
}

.article__title {
  box-sizing: border-box;
  width: 100%;
  min-height: 1.2em;
  field-sizing: content;
  padding: 0;
  border: 0;
  outline: none;
  resize: none;
  overflow: hidden;
  background: none;
  font: inherit;
  font-size: 32px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -.02em;
  color: var(--fg);
}

.article__title::placeholder {
  color: var(--st-idle-dot);
}

.article__divider {
  height: 1px;
  margin: 2px 0;
  background: var(--border-soft);
}

.article__doc :deep(.ProseMirror) {
  min-height: 320px;
}

.params {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 18px;
  width: 300px;
  padding: 22px;
  overflow-y: auto;
  border-left: 1px solid var(--border);
  background: var(--bg-muted);
}

.params__title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 600;
}

.params__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.params__label {
  font-size: 12.5px;
  color: var(--fg-secondary);
}

.params__hint {
  font-size: 12px;
  line-height: 1.45;
  color: var(--fg-icon);
}

.params__note {
  resize: vertical;
  font-size: var(--text-xs);
}

.params__notify {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--fg-label);
  cursor: pointer;
}

.params__notify input {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: var(--brand-fill);
}

.tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.tags__tag {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 4px 0 9px;
  border: 1px solid var(--border-field);
  border-radius: var(--r-chip);
  background: var(--bg);
  font-size: 12px;
  color: var(--fg-label);
}

.tags__remove {
  display: flex;
  padding: 2px;
  border: 0;
  background: none;
  color: var(--fg-icon);
  cursor: pointer;
}

.tags__remove:hover {
  color: var(--fg);
}

.tags__remove svg {
  width: 11px;
  height: 11px;
}

.tags__input {
  box-sizing: border-box;
  width: 110px;
  height: 24px;
  padding: 0 8px;
  border: 1px solid var(--brand-fill);
  border-radius: var(--r-chip);
  font: inherit;
  font-size: 12px;
  outline: none;
}

.tags__add {
  height: 24px;
  padding: 0 8px;
  border: 0;
  background: none;
  font: inherit;
  font-size: 12px;
  color: var(--brand-fill);
  cursor: pointer;
}
</style>

<style scoped src="./wiki-doc.css"></style>
