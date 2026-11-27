<template>
  <div class="defect">
    <div v-if="!defect" class="defect__message">{{ loadError ?? 'Загружаем дефект…' }}</div>

    <template v-else>
      <header class="head">
        <div class="head__text">
          <div class="head__meta">
            <span class="head__code">{{ defectCode(defect.number) }}</span>
            <DefectStatusChip :status="defect.status"/>
            <span class="head__severity"><SeverityIcon :severity="defect.severity"/>{{ severities[defect.severity] }}</span>
          </div>
          <h2 class="head__title">{{ defect.title }}</h2>
        </div>
        <div class="head__actions">
          <WatchButton class="head-btn" :project-key="projectKey" kind="defects" :ref-id="number"/>
          <RouterLink v-if="canEdit" class="head-btn" :to="{ name: 'defect-edit', params: { key: projectKey, number } }">
            <PencilIcon/>Редактировать
          </RouterLink>
          <DropdownMenu v-if="canEdit" align="right">
            <template #trigger="{ toggle }">
              <button class="head-btn" type="button" @click="toggle">Сменить статус<ChevronDownIcon/></button>
            </template>
            <button v-for="(label, status) in statuses" :key="status" class="dropdown__item" type="button" @click="save({ status })">
              <CheckSmallIcon :style="{ visibility: defect.status === status ? 'visible' : 'hidden' }"/>{{ label }}
            </button>
          </DropdownMenu>
          <DropdownMenu align="right">
            <template #trigger="{ toggle, open }">
              <button class="tool-btn" :class="{ 'tool-btn--on': open }" type="button" aria-label="Ещё" title="Ещё" @click="toggle"><MoreIcon/></button>
            </template>
            <button class="dropdown__item" type="button" @click="copyLink"><LinkIcon/>Скопировать ссылку</button>
            <template v-if="canDelete">
              <div class="dropdown__divider"></div>
              <button class="dropdown__item dropdown__item--danger" type="button" @click="isDeleting = true"><TrashIcon/>Удалить</button>
            </template>
          </DropdownMenu>
        </div>
      </header>

      <div class="body">
        <div class="body__main">
          <section v-if="defect.preconditions" class="section">
            <h3 class="section__title">Предусловия</h3>
            <MarkdownText class="section__text" :text="defect.preconditions"/>
          </section>

          <section class="section">
            <h3 class="section__title">Шаги воспроизведения</h3>
            <ol class="steps">
              <li v-for="(step, index) in defect.steps" :key="index"><MarkdownText :text="step"/></li>
            </ol>
          </section>

          <div class="results">
            <section class="result result--actual">
              <span class="result__title"><XIcon/>Фактический результат</span>
              <MarkdownText class="result__text" :text="defect.actualResult"/>
            </section>
            <section class="result result--expected">
              <span class="result__title"><CheckSmallIcon/>Ожидаемый результат</span>
              <MarkdownText class="result__text" :text="defect.expectedResult"/>
            </section>
          </div>

          <section class="section">
            <h3 class="section__title">Вложения <span class="section__count">{{ attachmentsCount }}</span></h3>
            <AttachmentList :api="attachmentsApi" :can-edit="canEdit" tiles @count="(count) => attachmentsCount = count"/>
          </section>

          <section class="section">
            <h3 class="section__title">Комментарии <span class="section__count">{{ commentsCount }}</span></h3>
            <CommentThread
                :api="commentsApi"
                :me="me"
                :events="statusEvents"
                :can-comment="canComment"
                :can-moderate="canDelete"
                :members="members"
                empty-text="Комментариев пока нет"
                @count="(count) => commentsCount = count"
            />
          </section>
        </div>

        <aside class="props">
          <section class="props__section">
            <span class="props__label">Статус</span>
            <SelectField
                v-if="canEdit"
                :model-value="defect.status"
                :options="statusOptions"
                aria-label="Статус"
                @update:model-value="(status) => save({ status })"
            />
            <DefectStatusChip v-else :status="defect.status" full/>
          </section>

          <section class="props__section">
            <span class="props__label">Серьёзность</span>
            <span class="props__value"><SeverityIcon :severity="defect.severity"/>{{ severities[defect.severity] }}</span>
          </section>



          <section class="props__section">
            <span class="props__label">Сборка и стенд</span>
            <span class="props__value">
              <code class="props__mono">{{ defect.build }}</code>
              <code v-if="defect.stand" class="props__mono">{{ defect.stand }}</code>
            </span>
          </section>

          <section class="props__section">
            <span class="props__label">Завёл</span>
            <span class="props__value">
              <template v-if="defect.createdBy"><UserAvatar :user="defect.createdBy" :size="22"/>{{ fullName(defect.createdBy) }}</template>
              <span class="props__hint">{{ dayMonthShort(defect.createdAt) }}</span>
            </span>
          </section>

          <section class="props__section">
            <span class="props__label">История статусов</span>
            <div v-for="(change, index) in historyNewestFirst" :key="index" class="history">
              <span class="history__status" :class="`history__status--${change.to}`">{{ statuses[change.to] }}</span>
              <span class="history__date">{{ relativeDayShort(change.createdAt) }}</span>
            </div>
          </section>
        </aside>
      </div>

      <ConfirmModal
          v-if="isDeleting"
          title="Удалить дефект?"
          confirm-label="Удалить"
          danger
          :busy="isBusy"
          @confirm="remove"
          @close="isDeleting = false"
      >
        <p><b>{{ defectCode(defect.number) }} {{ defect.title }}</b> удалится вместе с комментариями и вложениями. Отменить это нельзя.</p>
      </ConfirmModal>
    </template>
  </div>
</template>

<script>
import {
  addDefectComment, deleteDefect, deleteDefectAttachment, deleteDefectComment, editDefectComment, getDefect, listDefectComments,
  updateDefect, uploadDefectAttachment,
} from "@/api/defects";
import {getErrorMessage} from "@/api/http";
import {TOAST} from "@/utils/consts";
import {fullName, shortName} from "@/utils/user";
import {dayMonthShort, relativeDay} from "@/utils/date";
import {defectCode, DEFECT_SEVERITIES, DEFECT_STATUSES} from "@/utils/defects";
import {optionsOf} from "@/utils/options";
import DropdownMenu from "@/components/DropdownMenu.vue";
import ConfirmModal from "@/components/ConfirmModal.vue";
import SelectField from "@/components/SelectField.vue";
import UserAvatar from "@/components/UserAvatar.vue";
import MarkdownText from "@/components/MarkdownText.vue";
import AttachmentList from "@/components/AttachmentList.vue";
import CommentThread from "@/components/CommentThread.vue";
import SeverityIcon from "@/components/defects/SeverityIcon.vue";
import DefectStatusChip from "@/components/defects/DefectStatusChip.vue";
import PencilIcon from "@/components/Icons/PencilIcon.vue";
import WatchButton from "@/components/inbox/WatchButton.vue";
import ChevronDownIcon from "@/components/Icons/ChevronDownIcon.vue";
import CheckSmallIcon from "@/components/Icons/CheckSmallIcon.vue";
import MoreIcon from "@/components/Icons/MoreIcon.vue";
import LinkIcon from "@/components/Icons/LinkIcon.vue";
import TrashIcon from "@/components/Icons/TrashIcon.vue";
import XIcon from "@/components/Icons/XIcon.vue";
import FileIcon from "@/components/Icons/FileIcon.vue";

/** Открытый дефект (макет M2): описание, вложения и комментарии со сменами статуса; справа — свойства и история */
export default {
  name: 'DefectView',
  components: {
    DropdownMenu, ConfirmModal, SelectField, UserAvatar, MarkdownText, AttachmentList, CommentThread, SeverityIcon,
    DefectStatusChip, PencilIcon, ChevronDownIcon, CheckSmallIcon, MoreIcon, LinkIcon, TrashIcon, XIcon,
    FileIcon, WatchButton,
  },
  emits: ['changed', 'deleted'],

  props: {
    projectKey: { type: String, required: true },
    number: { type: Number, required: true },
    me: { type: Object, required: true },
    canEdit: { type: Boolean, default: false },
    canDelete: { type: Boolean, default: false },
    canComment: { type: Boolean, default: false },
    /** Участники проекта — для @-упоминаний */
    members: { type: Array, default: () => [] },
  },

  data() {
    return {
      defect: null,
      loadError: null,
      commentsCount: 0,
      attachmentsCount: 0,
      isDeleting: false,
      isBusy: false,
      statuses: DEFECT_STATUSES,
      severities: DEFECT_SEVERITIES,
      statusOptions: optionsOf(DEFECT_STATUSES),
    }
  },

  computed: {
    historyNewestFirst() {
      return [...this.defect.statusChanges].reverse()
    },

    // Смены статуса в ленте комментариев; заведение дефекта — не событие ленты
    statusEvents() {
      return this.defect.statusChanges
          .filter((change) => change.from)
          .map((change, index) => ({
            id: index,
            createdAt: change.createdAt,
            // Без «сменил/сменила»: род по имени не угадываем
            text: `${change.author ? shortName(change.author) : 'Пользователь удалён'} — статус «${DEFECT_STATUSES[change.to]}»`,
          }))
    },

    attachmentsApi() {
      const { projectKey: key, number } = this
      return {
        list: async () => this.defect.attachments,
        upload: (file, onProgress) => uploadDefectAttachment(key, number, file, onProgress),
        remove: (id) => deleteDefectAttachment(key, number, id),
      }
    },

    commentsApi() {
      const { projectKey: key, number } = this
      return {
        list: () => listDefectComments(key, number),
        add: (body) => addDefectComment(key, number, body),
        edit: (id, body) => editDefectComment(key, number, id, body),
        remove: (id) => deleteDefectComment(key, number, id),
      }
    },
  },

  created() {
    this.load()
  },

  methods: {
    defectCode,
    fullName,
    dayMonthShort,

    // «сегодня», «вчера», «20 сент.» — для истории статусов
    relativeDayShort(date) {
      return relativeDay(date).split(',')[0]
    },

    async load() {
      try {
        this.defect = await getDefect(this.projectKey, this.number)
        this.attachmentsCount = this.defect.attachments.length
      } catch (error) {
        this.loadError = error.response?.status === 404 ? 'Дефект не найден — возможно, его удалили' : getErrorMessage(error)
      }
    },

    async save(changes) {
      try {
        this.defect = await updateDefect(this.projectKey, this.number, changes)
        this.$emit('changed', this.defect)
      } catch (error) {
        this.$toast.error(TOAST.TITLES.DEFECTS.SAVE_ERROR, getErrorMessage(error))
      }
    },

    async copyLink() {
      await navigator.clipboard.writeText(location.href)
      this.$toast.success(TOAST.TITLES.SCENARIOS.LINK_COPIED)
    },

    async remove() {
      this.isBusy = true
      try {
        await deleteDefect(this.projectKey, this.number)
        this.$toast.success(TOAST.TITLES.DEFECTS.DELETED)
        this.$emit('deleted', this.defect)
      } catch (error) {
        this.$toast.error(TOAST.TITLES.DEFECTS.ACTION_ERROR, getErrorMessage(error))
      } finally {
        this.isBusy = false
      }
    },
  },
}
</script>

<style scoped>
/* Размеры и цвета — из макета M2 */
.defect {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.defect__message {
  margin: auto;
  color: var(--fg-muted);
}

.head {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 22px 32px 18px;
  border-bottom: 1px solid var(--border);
}

.head__text {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
  min-width: 0;
}

.head__meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: var(--fg-secondary);
}

.head__code {
  font-family: var(--font-mono);
  color: var(--fg-muted);
}

.head__severity {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.head__title {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  letter-spacing: -.015em;
  line-height: 1.3;
}

.head__actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.head-btn {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  padding: 0 13px;
  border: 1px solid var(--border-field);
  border-radius: var(--r-md);
  background: var(--bg);
  font: inherit;
  font-size: 13.5px;
  color: var(--fg-strong-2);
  text-decoration: none;
  cursor: pointer;
}

.head-btn:hover {
  background: var(--bg-muted);
}

.head-btn svg {
  width: 14px;
  height: 14px;
}

.body {
  flex: 1;
  display: flex;
  min-height: 0;
}

.body__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
  padding: 24px 32px 40px;
  overflow-y: auto;
}

.section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.section__title {
  margin: 0;
  font-size: var(--text-h2);
  font-weight: 600;
}

.section__count {
  margin-left: 4px;
  font-weight: 400;
  color: var(--fg-icon);
}

.section__text,
.steps {
  font-size: var(--text-ui);
  line-height: 1.6;
}

.steps {
  margin: 0;
  padding-left: 20px;
}

.results {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.result {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 16px;
  border: 1px solid;
  border-radius: 8px;
}

.result--actual {
  border-color: var(--run-failed-line);
  background: var(--run-failed-row);
}

.result--expected {
  border-color: var(--run-passed-line);
  background: var(--run-passed-row);
}

.result__title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 500;
}

.result--actual .result__title { color: var(--run-failed-fg); }
.result--expected .result__title { color: var(--run-passed-fg); }

.result__title svg {
  width: 13px;
  height: 13px;
}

.result__text {
  font-size: var(--text-ui);
  line-height: 1.55;
}

/* Свойства справа — как панель свойств сценария */
.props {
  box-sizing: border-box;
  flex-shrink: 0;
  width: 310px;
  padding: 6px 22px 24px;
  overflow-y: auto;
  border-left: 1px solid var(--border);
  background: var(--bg-muted);
}

.props__section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 0;
  border-top: 1px solid var(--border-soft);
}

.props__section:first-child {
  border-top: 0;
}

.props__label {
  font-size: 12px;
  letter-spacing: .05em;
  text-transform: uppercase;
  color: var(--fg-muted);
}

.props__value {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
}

.props__value--spread {
  justify-content: space-between;
}

.props__hint,
.props__none {
  font-size: 12px;
  color: var(--fg-icon);
}

.props__none {
  font-size: 13px;
}

.props__mono {
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--bg-code);
  font-family: var(--font-mono);
  font-size: 12.5px;
}

.found {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.found__text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.found__main {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 13px;
  color: var(--fg);
  text-decoration: none;
}

a.found__main:hover {
  color: var(--brand);
}

.found__main svg {
  flex-shrink: 0;
  width: 13px;
  height: 13px;
  color: var(--fg-icon);
}

.found__main--sub {
  padding-left: 19px;
  font-size: 12.5px;
  color: var(--fg-secondary);
}

.found__code {
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--brand-fill);
}

.found__step,
.found__first {
  padding-left: 19px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 12px;
  color: var(--fg-muted);
}

.found__first {
  padding-left: 0;
}

.history {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
}

.history__status--reopened { color: var(--run-failed-fg); }
.history__status--in_progress { color: var(--brand-fill); }
.history__status--fixed { color: var(--run-blocked-fg); }
.history__status--closed { color: var(--run-passed-fg); }

.history__date {
  font-size: 12.5px;
  color: var(--fg-muted);
}
</style>
