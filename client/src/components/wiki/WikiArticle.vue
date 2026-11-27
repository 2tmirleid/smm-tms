<template>
  <div class="article-page">
    <div v-if="!page" class="article-page__message">{{ loadError ?? 'Загружаем страницу…' }}</div>

    <template v-else>
      <div class="bar">
        <span class="bar__spacer"></span>
        <button class="bar__comments" type="button" @click="scrollToComments">{{ commentsLabel(commentsCount) }}</button>
        <WatchButton class="btn bar__watch" :project-key="projectKey" kind="wiki-pages" :ref-id="pageId" @change="watchers = $event.watchers"/>
        <RouterLink v-if="page.canEdit" class="btn-primary bar__edit" :to="{ name: 'wiki-edit', params: { key: projectKey, page: pageId } }">
          <PencilIcon/>{{ page.draft ? 'Продолжить правку' : 'Редактировать' }}
        </RouterLink>
        <DropdownMenu v-if="menuActions.length" align="right">
          <template #trigger="{ toggle, open }">
            <button class="tool-btn" :class="{ 'tool-btn--on': open }" type="button" aria-label="Ещё" title="Ещё" :disabled="isBusy" @click="toggle">
              <MoreIcon/>
            </button>
          </template>
          <template v-for="action in menuActions" :key="action.key">
            <div v-if="action.divider" class="dropdown__divider"></div>
            <button class="dropdown__item" :class="{ 'dropdown__item--danger': action.danger }" type="button" @click="action.run">
              <component :is="action.icon"/>{{ action.label }}
            </button>
          </template>
        </DropdownMenu>
      </div>

      <div class="body">
        <div ref="scroller" class="body__main" @scroll="updateActiveHeading">
          <article class="article">
            <div class="article__head">
              <div class="crumbs"><BookIcon/>Вики<template v-for="name in sectionPath" :key="name"><span class="crumbs__sep">›</span>{{ name }}</template></div>
              <h1 class="article__title">{{ page.title }}</h1>
              <div class="meta">
                <span v-if="page.owner" class="meta__owner"><UserAvatar :user="page.owner" :size="24"/>{{ shortName(page.owner) }} · владелец</span>
                <span v-if="page.owner" class="meta__sep">·</span>
                <span class="meta__nowrap">{{ editedLabel }}</span>
                <span class="meta__sep">·</span>
                <WikiStatusChip :status="page.status"/>
                <span v-if="statusNote" class="meta__note">{{ statusNote }}</span>
              </div>
            </div>
            <div class="article__divider"></div>

            <WikiContent v-if="hasContent" ref="content" :project-key="projectKey" :doc="page.content" :attachments="page.attachments" @headings="headings = $event"/>
            <p v-else class="article__empty">Страница пока пустая</p>

            <section ref="comments" class="comments">
              <h2 class="comments__title">Комментарии<span v-if="commentsCount" class="comments__count"> · {{ commentsCount }}</span></h2>
              <CommentThread
                  :api="commentsApi"
                  :me="user"
                  :can-comment="canWrite"
                  :can-moderate="canModerate"
                  :members="members"
                  empty-text="Комментариев пока нет"
                  @count="(count) => commentsCount = count"
              />
            </section>
          </article>
        </div>

        <aside class="aside">
          <div class="toc">
            <span class="toc__label">На этой странице</span>
            <button
                v-for="(heading, index) in headings"
                :key="index"
                class="toc__item"
                :class="{ 'toc__item--active': activeHeading === index, 'toc__item--sub': heading.level === 3 }"
                type="button"
                @click="scrollToHeading(index)"
            >
              {{ heading.text }}
            </button>
            <button class="toc__item" :class="{ 'toc__item--active': activeHeading === 'comments' }" type="button" @click="scrollToComments">
              Комментарии<template v-if="commentsCount"> · {{ commentsCount }}</template>
            </button>
          </div>

          <div v-if="related.length || page.backlinks.length" class="aside__group">
            <span class="toc__label">Связано</span>
            <component :is="canOpenTms ? 'RouterLink' : 'span'" v-for="item in related" :key="item.key" class="aside__link" :to="canOpenTms ? item.to : null"><component :is="item.icon"/>{{ item.label }}</component>
            <button v-if="page.backlinks.length" class="aside__link" type="button" @click="isBacklinksOpen = !isBacklinksOpen">
              <FileIcon/>Ссылаются: {{ pagesLabel(page.backlinks.length) }}
            </button>
            <template v-if="isBacklinksOpen">
              <RouterLink v-for="link in page.backlinks" :key="link.id" class="aside__link aside__link--nested" :to="{ name: 'wiki-page', params: { key: projectKey, page: link.id } }">
                {{ link.title }}
              </RouterLink>
            </template>
          </div>

          <div class="aside__group">
            <button class="aside__link" type="button" :disabled="!page.version" @click="isHistoryOpen = true"><HistoryIcon/>История версий · {{ page.version }}</button>
            <DropdownMenu v-if="watchers !== null" :width="260" :auto-close="false">
              <template #trigger="{ toggle }">
                <button class="aside__link" type="button" :disabled="!watchers" @click="showWatchers(toggle)">
                  <EyeIcon/>Отслеживают {{ watchersLabel(watchers) }}
                </button>
              </template>
              <div class="watchers">
                <span class="watchers__title">Отслеживают страницу</span>
                <p v-if="!watcherList" class="watchers__empty">Загружаем…</p>
                <span v-for="watcher in watcherList" :key="watcher.id" class="watchers__item">
                  <UserAvatar :user="watcher" :size="24"/>{{ fullName(watcher) }}
                </span>
              </div>
            </DropdownMenu>
            <button class="aside__link" type="button" :disabled="!page.attachments.length" @click="isAttachmentsOpen = !isAttachmentsOpen">
              <PaperclipIcon/>Вложения · {{ page.attachments.length }}
            </button>
            <template v-if="isAttachmentsOpen">
              <a v-for="file in page.attachments" :key="file.id" class="aside__link aside__link--nested" :href="assetUrl(file.url)" target="_blank" rel="noopener">
                {{ file.fileName }}<span class="aside__size">{{ formatSize(file.size) }}</span>
              </a>
            </template>
          </div>
        </aside>
      </div>
    </template>

    <NamePromptModal
        v-if="isMarkingOutdated"
        title="Отметить устаревшей"
        label="Что устарело"
        submit-label="Отметить"
        :maxlength="500"
        :busy="isBusy"
        @submit="markOutdated"
        @close="isMarkingOutdated = false"
    />

    <WikiTemplateFormModal
        v-if="isMakingTemplate"
        title="Сделать шаблоном"
        submit-label="Сделать шаблоном"
        :initial="{ name: page.title }"
        hint="В шаблон попадут опубликованные название, текст и картинки страницы. Страница останется как есть."
        :busy="isBusy"
        @submit="makeTemplate"
        @close="isMakingTemplate = false"
    />

    <WikiHistoryModal v-if="isHistoryOpen" :project-key="projectKey" :page-id="pageId" :attachments="page.attachments" @close="isHistoryOpen = false"/>

    <ConfirmModal
        v-if="isDeleting"
        title="Удалить страницу?"
        confirm-label="Удалить"
        danger
        :busy="isBusy"
        @confirm="remove"
        @close="isDeleting = false"
    >
      <p>Страница «{{ page.title }}» удалится вместе с комментариями. Отменить удаление нельзя.</p>
    </ConfirmModal>
  </div>
</template>

<script>
import {markRaw} from "vue";
import {mapActions, mapState} from "pinia";
import {useAuthStore} from "@/stores/auth";
import {useWikiTreeStore} from "@/stores/wikiTree";
import {
  addWikiComment,
  confirmWikiPage,
  createWikiTemplate,
  deleteWikiComment,
  deleteWikiPage,
  editWikiComment,
  getWikiPage,
  listWikiComments,
  markWikiPageOutdated,
  setWikiPagePinned,
} from "@/api/wiki";
import {assetUrl, getErrorMessage} from "@/api/http";
import {TOAST} from "@/utils/consts";
import {canPinWiki, canWriteWiki, isAdmin} from "@/utils/access";
import {dayMonthShort, timeAgo} from "@/utils/date";
import {fullName, plural, shortName} from "@/utils/user";
import {folderPath} from "@/utils/folders";
import {defectCode} from "@/utils/defects";
import {formatSize} from "@/utils/format";
import {pagesLabel, relatedOf} from "@/utils/wiki";
import {canOpenTms} from "@/components/wiki/editor/context";
import CommentThread from "@/components/CommentThread.vue";
import ConfirmModal from "@/components/ConfirmModal.vue";
import DropdownMenu from "@/components/DropdownMenu.vue";
import NamePromptModal from "@/components/NamePromptModal.vue";
import UserAvatar from "@/components/UserAvatar.vue";
import WikiContent from "@/components/wiki/WikiContent.vue";
import WikiHistoryModal from "@/components/wiki/WikiHistoryModal.vue";
import WikiTemplateFormModal from "@/components/wiki/WikiTemplateFormModal.vue";
import WikiStatusChip from "@/components/wiki/WikiStatusChip.vue";
import BugIcon from "@/components/Icons/BugIcon.vue";
import FileIcon from "@/components/Icons/FileIcon.vue";
import FolderClosedIcon from "@/components/Icons/FolderClosedIcon.vue";
import HistoryIcon from "@/components/Icons/HistoryIcon.vue";
import PaperclipIcon from "@/components/Icons/PaperclipIcon.vue";
import PencilIcon from "@/components/Icons/PencilIcon.vue";
import EyeIcon from "@/components/Icons/EyeIcon.vue";
import WatchButton from "@/components/inbox/WatchButton.vue";
import {watchersLabel} from "@/utils/notifications";
import {listWatchers} from "@/api/notifications";
import TemplateIcon from "@/components/Icons/TemplateIcon.vue";
import BookIcon from "@/components/Icons/BookIcon.vue";
import CheckSmallIcon from "@/components/Icons/CheckSmallIcon.vue";
import MoreIcon from "@/components/Icons/MoreIcon.vue";
import PinIcon from "@/components/Icons/PinIcon.vue";
import TrashIcon from "@/components/Icons/TrashIcon.vue";
import WarningIcon from "@/components/Icons/WarningIcon.vue";

// Заголовок считается текущим, когда поднялся выше этой отметки от верха прокрутки
const ACTIVE_OFFSET = 80

/**
 * Страница вики для чтения (макет N2): шапка с действиями, текст, оглавление «На этой странице» и комментарии.
 * Править текст — в редакторе; здесь — закрепить, отметить устаревшей, подтвердить актуальность, удалить
 */
export default {
  name: 'WikiArticle',
  components: {
    CommentThread, ConfirmModal, DropdownMenu, NamePromptModal, UserAvatar, WikiContent, WikiHistoryModal, WikiStatusChip, WikiTemplateFormModal,
    BookIcon, EyeIcon, FileIcon, HistoryIcon, MoreIcon, PaperclipIcon, PencilIcon, WatchButton,
  },
  emits: ['changed', 'deleted'],

  props: {
    projectKey: { type: String, required: true },
    pageId: { type: Number, required: true },
    /** Проект с myRole и archived — для прав */
    project: { type: Object, required: true },
    /** Участники проекта — для @-упоминаний в комментариях */
    members: { type: Array, default: () => [] },
  },

  data() {
    return {
      page: null,
      loadError: null,
      commentsCount: 0,
      headings: [],
      activeHeading: null,
      isMarkingOutdated: false,
      isDeleting: false,
      isHistoryOpen: false,
      isMakingTemplate: false,
      isAttachmentsOpen: false,
      /** Сколько человек отслеживает страницу — от кнопки «Отслеживать» */
      watchers: null,
      /** Кто отслеживает — грузится, когда открывают список */
      watcherList: null,
      isBacklinksOpen: false,
      isBusy: false,
    }
  },

  computed: {
    ...mapState(useAuthStore, ['user']),
    ...mapState(useWikiTreeStore, ['sections']),

    canWrite() {
      return canWriteWiki(this.user, this.project)
    },

    canModerate() {
      return isAdmin(this.user) || this.project.myRole === 'lead'
    },

    isPublished() {
      return this.page.status !== 'draft'
    },

    hasContent() {
      return Boolean(this.page.content.content?.length)
    },

    sectionPath() {
      return folderPath(this.sections, this.page.sectionId)
    },

    editedLabel() {
      return this.page.version ? `изменено ${timeAgo(this.page.editedAt)} · версия ${this.page.version}` : `создано ${timeAgo(this.page.createdAt)}`
    },

    // Что стоит за статусом: до какого числа проверено, когда проверка была нужна, что устарело
    statusNote() {
      const { status, reviewedAt, reviewDueAt, outdatedReason } = this.page
      if (status === 'draft') return 'ещё не опубликована'
      if (status === 'outdated') return outdatedReason
      if (status === 'review') return `проверка была нужна ${dayMonthShort(reviewDueAt)}`
      if (!reviewDueAt) return null
      return reviewedAt ? `проверено ${dayMonthShort(reviewedAt)} · до ${dayMonthShort(reviewDueAt)}` : `проверить до ${dayMonthShort(reviewDueAt)}`
    },

    // «Участнику» разделы TMS закрыты: элементы в «Связано» — без ссылок
    canOpenTms() {
      return canOpenTms(this.projectKey)
    },

    // Элементы TMS из текста — ссылками на них
    related() {
      const key = this.projectKey
      const views = {
        tmsDefect: ({ number, label }) => ({ icon: BugIcon, label: `${defectCode(number)} ${label}`, to: { name: 'defect', params: { key, number } } }),
        tmsDefects: ({ status }) => ({ icon: BugIcon, label: status === 'open' ? 'Открытые дефекты' : 'Все дефекты', to: { name: 'defects', params: { key } } }),
      }
      return relatedOf(this.page.content).map((item, index) => ({ key: index, ...views[item.type](item.attrs) }))
    },

    menuActions() {
      const actions = []
      if (canPinWiki(this.user, this.project)) {
        actions.push({ key: 'pin', icon: markRaw(PinIcon), label: this.page.pinnedAt ? 'Открепить с главной' : 'Закрепить на главной', run: this.togglePin })
        actions.push({ key: 'template', icon: markRaw(TemplateIcon), label: 'Сделать шаблоном', run: () => { this.isMakingTemplate = true } })
      }
      if (this.isPublished && this.page.canEdit && this.page.status !== 'actual') {
        actions.push({ key: 'confirm', icon: markRaw(CheckSmallIcon), label: 'Подтвердить актуальность', run: this.confirm })
      }
      if (this.isPublished && this.canWrite && this.page.status !== 'outdated') {
        actions.push({ key: 'outdated', icon: markRaw(WarningIcon), label: 'Отметить устаревшей', run: () => { this.isMarkingOutdated = true } })
      }
      if (this.page.canEdit) {
        actions.push({ key: 'delete', icon: markRaw(TrashIcon), label: 'Удалить', danger: true, divider: actions.length > 0, run: () => { this.isDeleting = true } })
      }
      return actions
    },

    commentsApi() {
      const { projectKey: key, pageId: id } = this
      return {
        list: () => listWikiComments(key, id),
        add: (body) => addWikiComment(key, id, body),
        edit: (commentId, body) => editWikiComment(key, id, commentId, body),
        remove: (commentId) => deleteWikiComment(key, id, commentId),
      }
    },
  },

  watch: {
    pageId: {
      immediate: true,
      handler() {
        this.load()
      },
    },

    headings() {
      this.$nextTick(this.updateActiveHeading)
    },
  },

  methods: {
    watchersLabel,

    async showWatchers(toggle) {
      toggle()
      this.watcherList = null
      try {
        this.watcherList = await listWatchers(this.projectKey, 'wiki-pages', this.pageId)
      } catch (error) {
        this.watcherList = []
        this.$toast.error('Не удалось загрузить список', getErrorMessage(error))
      }
    },
    ...mapActions(useWikiTreeStore, ['reloadTemplates']),
    assetUrl,
    formatSize,
    pagesLabel,
    fullName,
    shortName,

    commentsLabel(count) {
      return count ? `${count} ${plural(count, ['комментарий', 'комментария', 'комментариев'])}` : 'Комментарии'
    },

    async load() {
      const id = this.pageId
      this.page = null
      this.loadError = null
      this.headings = []
      try {
        const page = await getWikiPage(this.projectKey, id)
        if (id !== this.pageId) return
        this.setPage(page)
      } catch (error) {
        if (id === this.pageId) this.loadError = getErrorMessage(error)
      }
    },

    setPage(page) {
      this.page = page
      this.commentsCount = page.commentsCount
      this.$emit('changed', page)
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

    togglePin() {
      const pinned = !this.page.pinnedAt
      return this.run(async () => this.setPage(await setWikiPagePinned(this.projectKey, this.pageId, pinned)),
          pinned ? TOAST.TITLES.WIKI.PINNED : TOAST.TITLES.WIKI.UNPINNED)
    },

    confirm() {
      return this.run(async () => this.setPage(await confirmWikiPage(this.projectKey, this.pageId)), TOAST.TITLES.WIKI.CONFIRMED)
    },

    async markOutdated(reason) {
      const done = await this.run(async () => this.setPage(await markWikiPageOutdated(this.projectKey, this.pageId, reason)),
          TOAST.TITLES.WIKI.MARKED_OUTDATED)
      if (done) this.isMarkingOutdated = false
    },

    async makeTemplate(fields) {
      const done = await this.run(async () => {
        await createWikiTemplate(this.projectKey, this.pageId, fields)
        await this.reloadTemplates()
      }, TOAST.TITLES.WIKI.TEMPLATE_CREATED)
      if (done) this.isMakingTemplate = false
    },

    async remove() {
      const done = await this.run(() => deleteWikiPage(this.projectKey, this.pageId), TOAST.TITLES.WIKI.PAGE_DELETED)
      if (done) this.$emit('deleted', this.pageId)
    },

    // --- Оглавление --------------------------------------------------------

    scrollToHeading(index) {
      this.$refs.content?.headingElements()[index]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    },

    scrollToComments() {
      this.$refs.comments?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    },

    // Текущий — последний заголовок, ушедший выше отметки; в самом верху — первый, в самом низу — комментарии
    updateActiveHeading() {
      const scroller = this.$refs.scroller
      if (!scroller) return
      const headings = this.$refs.content?.headingElements() ?? []
      const atBottom = scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2
      const top = scroller.getBoundingClientRect().top + ACTIVE_OFFSET
      const passed = (element) => element.getBoundingClientRect().top <= top
      if (atBottom || (this.$refs.comments && passed(this.$refs.comments))) {
        this.activeHeading = 'comments'
        return
      }
      const index = scroller.scrollTop === 0 ? -1 : headings.findLastIndex(passed)
      this.activeHeading = index === -1 ? (headings.length ? 0 : null) : index
    },
  },
}
</script>

<style scoped>
/* Размеры и цвета — из макета N2 */
.article-page {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.article-page__message {
  margin: auto;
  color: var(--fg-muted);
}

.bar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 8px;
  height: 52px;
  padding: 0 28px;
  border-bottom: 1px solid var(--border-faint);
}

.bar__spacer {
  flex: 1;
}

.bar__comments {
  margin-right: 8px;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 13px;
  color: var(--fg-muted);
  cursor: pointer;
}

.bar__comments:hover {
  color: var(--brand-fill);
}

/* Страница и панель справа — по центру, как в макете N2; прокручивается только страница, панель стоит на месте */
.body {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(0, 1fr) minmax(0, 780px) 56px 270px minmax(28px, 1fr);
  grid-template-rows: minmax(0, 1fr);
  min-height: 0;
}

/* Справа от текста до полосы прокрутки — столько же, сколько от неё до панели (колонка 56px).
   align-items: flex-start — иначе страница растягивается на высоту окна и теряет отступ снизу */
.body__main {
  grid-column: 1 / 3;
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  min-height: 0;
  padding: 32px 56px 0 40px;
  overflow-y: auto;
}

.article {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: min(780px, 100%);
  min-width: 0;
  padding-bottom: 64px;
}

.article__head {
  display: flex;
  flex-direction: column;
  gap: 12px;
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
  margin: 0;
  font-size: 32px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -.02em;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
  font-size: 13px;
  color: var(--fg-secondary);
}

.meta__owner {
  display: flex;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
}

.meta__sep {
  color: var(--st-idle-dot);
}

.meta__nowrap {
  white-space: nowrap;
}

.meta__note {
  color: var(--fg-icon);
}

.article__divider {
  height: 1px;
  margin: 6px 0;
  background: var(--border-soft);
}

.article__empty {
  margin: 0;
  font-size: var(--text-body);
  color: var(--fg-muted);
}

.comments {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid var(--border-soft);
  scroll-margin-top: 24px;
}

.comments__title {
  margin: 0;
  font-size: 19px;
  font-weight: 600;
  letter-spacing: -.01em;
}

.comments__count {
  color: var(--fg-muted);
  font-weight: 500;
}

.aside {
  grid-column: 4;
  min-height: 0;
  padding: 34px 0 24px;
  overflow-y: auto;
}

.toc {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.toc__label {
  padding-bottom: 8px;
  font-size: 11.5px;
  letter-spacing: .05em;
  text-transform: uppercase;
  color: var(--fg-muted);
}

.toc__item {
  padding: 5px 0 5px 12px;
  border: 0;
  border-left: 2px solid var(--border-soft);
  background: none;
  font: inherit;
  font-size: var(--text-xs);
  text-align: left;
  color: var(--fg-secondary);
  cursor: pointer;
}

.toc__item:hover {
  color: var(--fg);
}

/* Подзаголовок — с отступом под своим заголовком */
.toc__item--sub {
  padding-left: 26px;
  font-size: 13px;
}

.toc__item--active,
.toc__item--active:hover {
  border-left-color: var(--brand-fill);
  font-weight: 500;
  color: var(--brand-fill);
}

.aside__group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 24px;
  padding-top: 18px;
  border-top: 1px solid var(--border-soft);
  font-size: 13px;
}

.aside__link {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  text-align: left;
  color: var(--fg-label);
  text-decoration: none;
  cursor: pointer;
}

.aside__link:hover:not(:disabled) {
  color: var(--brand-fill);
}

.aside__link:disabled {
  cursor: default;
}

.watchers {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 320px;
  overflow-y: auto;
  padding: 4px;
}

.watchers__title {
  padding: 4px 6px 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--fg-muted);
}

.watchers__item {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 32px;
  padding: 0 6px;
  font-size: var(--text-sm);
  color: var(--fg-strong-2);
}

.watchers__empty {
  margin: 0;
  padding: 4px 6px;
  font-size: var(--text-xs);
  color: var(--fg-muted);
}

.aside__link svg {
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  color: var(--fg-icon);
}

.aside__link--nested {
  padding-left: 22px;
  font-size: 12.5px;
  color: var(--fg-secondary);
}

.aside__size {
  margin-left: auto;
  padding-left: 8px;
  font-size: 12px;
  white-space: nowrap;
  color: var(--fg-icon);
}

.bar__watch {
  height: 34px;
  font-size: var(--text-xs);
}

.bar__edit {
  height: 34px;
  font-size: var(--text-xs);
  text-decoration: none;
}
</style>
