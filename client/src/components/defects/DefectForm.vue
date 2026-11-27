<template>
  <div class="form">
    <header class="form__head">
      <h2 class="form__title">{{ title }}</h2>
      <span class="form__subtitle">{{ subtitle }}</span>
    </header>

    <div v-if="loadError" class="form__message">{{ loadError }}</div>
    <div v-else-if="!isReady" class="form__message">Загружаем…</div>

    <div v-else class="form__body">
      <div class="form__main">

        <label class="field-block">
          <span class="field-block__label">Название<span class="required">*</span></span>
          <input ref="title" v-model="form.title" class="field field-compact" maxlength="500" placeholder="Коротко: что сломано и где">
        </label>

        <label class="field-block">
          <span class="field-block__label">Предусловия</span>
          <textarea v-model="form.preconditions" class="field form__area" placeholder="Что должно быть готово до шагов: права, данные, настройки"></textarea>
        </label>

        <div class="field-block">
          <span class="field-block__label">Шаги воспроизведения<span class="required">*</span></span>
          <ol class="steps">
            <li v-for="(step, index) in form.steps" :key="step.uid" class="steps__row">
              <span class="steps__num">{{ index + 1 }}</span>
              <input
                  :ref="(el) => setStepInput(step.uid, el)"
                  v-model="step.text"
                  class="field field-compact"
                  :placeholder="index ? 'Следующее действие' : 'Что сделать первым'"
                  @keydown.enter.prevent="addStep(index + 1)"
              >
              <button class="icon-btn" type="button" title="Выше" :disabled="!index" @click="moveStep(index, -1)"><ArrowUpIcon/></button>
              <button class="icon-btn" type="button" title="Убрать шаг" :disabled="form.steps.length === 1" @click="form.steps.splice(index, 1)"><XIcon/></button>
            </li>
          </ol>
          <button class="link-btn steps__add" type="button" @click="addStep(form.steps.length)"><PlusIcon/>Добавить шаг</button>
        </div>

        <div class="form__pair">
          <label class="field-block">
            <span class="field-block__label">Фактический результат<span class="required">*</span></span>
            <textarea v-model="form.actualResult" class="field form__area" placeholder="Что произошло на самом деле"></textarea>
          </label>
          <label class="field-block">
            <span class="field-block__label">Ожидаемый результат<span class="required">*</span></span>
            <textarea v-model="form.expectedResult" class="field form__area" placeholder="Что должно было произойти"></textarea>
          </label>
        </div>

        <div v-if="!isEdit" class="field-block">
          <span class="field-block__label">Вложения</span>
          <div class="files">
            <span v-for="(file, index) in newFiles" :key="index" class="files__chip">
              <PaperclipIcon/>{{ file.name }}
              <button class="files__remove" type="button" :aria-label="`Не прикладывать ${file.name}`" @click="newFiles.splice(index, 1)"><XIcon/></button>
            </span>
            <span
                class="files__drop"
                :class="{ 'files__drop--over': isOver }"
                @dragover.prevent="isOver = true"
                @dragleave="isOver = false"
                @drop.prevent="onDrop"
            >
              <PaperclipIcon/>Перетащите файлы или
              <button class="link-btn" type="button" @click="$refs.file.click()">выберите</button>
              · скриншоты, логи, видео
            </span>
            <input ref="file" type="file" multiple hidden @change="onPick">
          </div>
        </div>
      </div>

      <aside class="form__side">
        <div class="field-block">
          <span class="field-block__label">Серьёзность<span class="required">*</span></span>
          <SelectField v-model="form.severity" :options="severityOptions" placeholder="Выберите: блокер, критический, высокий…" aria-label="Серьёзность"/>
        </div>

        <div class="field-block">
          <span class="field-block__label">Статус</span>
          <SelectField v-model="form.status" :options="statusOptions" aria-label="Статус"/>
        </div>

        <div class="field-block">
          <span class="field-block__label">Сборка и стенд<span class="required">*</span></span>
          <span class="form__pair form__pair--tight">
            <input v-model="form.build" class="field field-compact form__mono" maxlength="100" placeholder="Сборка" aria-label="Сборка">
            <input v-model="form.stand" class="field field-compact form__mono" maxlength="100" placeholder="Стенд" aria-label="Стенд">
          </span>
        </div>



        <div class="field-block">
          <span class="field-block__label">Автор</span>
          <span class="author">
            <UserAvatar :user="author" :size="22"/>{{ fullName(author) }}<span v-if="author.id === me.id" class="hint">— это вы</span>
          </span>
        </div>
      </aside>
    </div>

    <footer v-if="isReady" class="form__foot">
      <span class="form__status">{{ missing.length ? `Заполните обязательные поля: ${missing.join(', ')}` : 'Обязательные поля заполнены' }}</span>
      <span class="form__spacer"></span>
      <button class="btn" type="button" @click="cancel">Отмена</button>
      <button class="btn-primary" type="button" :disabled="isSaving" @click="submit()"><CheckSmallIcon/>{{ isEdit ? 'Сохранить' : 'Создать дефект' }}</button>
    </footer>
  </div>
</template>

<script>
import {createDefect, getDefect, updateDefect, uploadDefectAttachment} from "@/api/defects";
import {getErrorMessage} from "@/api/http";
import {TOAST} from "@/utils/consts";
import {fullName} from "@/utils/user";
import {readStored, removeStored, writeStored} from "@/utils/storage";
import {optionsOf} from "@/utils/options";
import {DEFECT_SEVERITIES, DEFECT_STATUSES} from "@/utils/defects";
import SelectField from "@/components/SelectField.vue";
import UserAvatar from "@/components/UserAvatar.vue";
import PlusIcon from "@/components/Icons/PlusIcon.vue";
import XIcon from "@/components/Icons/XIcon.vue";
import ArrowUpIcon from "@/components/Icons/ArrowUpIcon.vue";
import ArrowLeftIcon from "@/components/Icons/ArrowLeftIcon.vue";
import CheckSmallIcon from "@/components/Icons/CheckSmallIcon.vue";
import PaperclipIcon from "@/components/Icons/PaperclipIcon.vue";

let stepSeq = 0
const stepRow = (text = '') => ({ uid: ++stepSeq, text })

const REQUIRED = {
  title: 'название',
  steps: 'шаги',
  actualResult: 'фактический результат',
  expectedResult: 'ожидаемый результат',
  severity: 'серьёзность',
  build: 'сборку',
}

/**
 * Создание и редактирование дефекта.
 * Черновик нового дефекта хранится в браузере, пока его не создали или не отменили.
 */
export default {
  name: 'DefectForm',
  components: {
    SelectField, UserAvatar, PlusIcon, XIcon, ArrowUpIcon, ArrowLeftIcon, CheckSmallIcon, PaperclipIcon,
  },
  emits: ['saved', 'cancel'],

  props: {
    projectKey: { type: String, required: true },
    /** Номер дефекта для правки; null — новый */
    number: { type: Number, default: null },
    me: { type: Object, required: true },
  },

  data() {
    return {
      form: {
        title: '',
        preconditions: '',
        steps: [stepRow(), stepRow()],
        actualResult: '',
        expectedResult: '',
        severity: null,
        status: 'new',
        build: '',
        stand: '',
      },
      /** Новые файлы — загрузятся после создания */
      newFiles: [],
      author: this.me,
      isReady: false,
      loadError: null,
      isOver: false,
      isSaving: false,
      severityOptions: optionsOf(DEFECT_SEVERITIES),
      statusOptions: optionsOf(DEFECT_STATUSES),
    }
  },

  computed: {

    isEdit() {
      return this.number !== null
    },

    title() {
      if (this.isEdit) return 'Изменить дефект'
      return 'Новый дефект'
    },

    subtitle() {
      if (this.isEdit) return 'Та же форма, что при заведении'
      return 'Черновик сохраняется автоматически'
    },

    draftKey() {
      return `tms:defect-draft:${this.projectKey}:new`
    },

    missing() {
      const f = this.form
      const filled = {
        title: f.title.trim(),
        steps: f.steps.some((step) => step.text.trim()),
        actualResult: f.actualResult.trim(),
        expectedResult: f.expectedResult.trim(),
        severity: f.severity,
        build: f.build.trim(),
      }
      return Object.keys(REQUIRED).filter((field) => !filled[field]).map((field) => REQUIRED[field])
    },
  },

  watch: {
    // Черновик нового дефекта — в браузере, на каждое изменение
    form: {
      deep: true,
      handler(form) {
        if (this.isReady && !this.isEdit) writeStored(this.draftKey, form)
      },
    },
  },

  created() {
    // Поля ввода шагов по uid — чтобы поставить курсор в новый шаг
    this.stepInputs = new Map()
    this.load()
  },

  methods: {
    fullName,

    async load() {
      try {
        if (this.isEdit) await this.loadDefect()
        if (!this.isEdit) this.restoreDraft()
        this.isReady = true
        await this.$nextTick()
        this.$refs.title?.focus()
      } catch (error) {
        this.loadError = getErrorMessage(error)
      }
    },

    async loadDefect() {
      const defect = await getDefect(this.projectKey, this.number)
      Object.assign(this.form, {
        title: defect.title,
        preconditions: defect.preconditions ?? '',
        steps: defect.steps.map((text) => stepRow(text)),
        actualResult: defect.actualResult,
        expectedResult: defect.expectedResult,
        severity: defect.severity,
        status: defect.status,
        build: defect.build,
        stand: defect.stand ?? '',
      })
      this.author = defect.createdBy ?? this.me
    },

    restoreDraft() {
      const draft = readStored(this.draftKey)
      if (!draft) return
      Object.assign(this.form, { ...draft, steps: draft.steps.map((step) => stepRow(step.text)) })
    },

    setStepInput(uid, el) {
      if (el) this.stepInputs.set(uid, el)
      else this.stepInputs.delete(uid)
    },

    async addStep(index) {
      const row = stepRow()
      this.form.steps.splice(index, 0, row)
      await this.$nextTick()
      this.stepInputs.get(row.uid)?.focus()
    },

    moveStep(index, shift) {
      const [row] = this.form.steps.splice(index, 1)
      this.form.steps.splice(index + shift, 0, row)
    },

    onPick(event) {
      this.newFiles.push(...event.target.files)
      event.target.value = ''
    },

    onDrop(event) {
      this.isOver = false
      this.newFiles.push(...event.dataTransfer.files)
    },

    async request(action) {
      try {
        await action()
        return true
      } catch (error) {
        this.$toast.error(TOAST.TITLES.DEFECTS.SAVE_ERROR, getErrorMessage(error))
        return false
      }
    },

    fields() {
      const f = this.form
      return {
        title: f.title.trim(),
        preconditions: f.preconditions.trim() || null,
        steps: f.steps.map((step) => step.text.trim()).filter(Boolean),
        actualResult: f.actualResult.trim(),
        expectedResult: f.expectedResult.trim(),
        severity: f.severity,
        status: f.status,
        build: f.build.trim(),
        stand: f.stand.trim() || null,
      }
    },

    async submit() {
      if (this.missing.length) {
        this.$toast.error(TOAST.TITLES.DEFECTS.SAVE_ERROR, `Заполните: ${this.missing.join(', ')}`)
        return
      }
      this.isSaving = true
      const done = await this.request(async () => {
        const defect = this.isEdit
            ? await updateDefect(this.projectKey, this.number, this.fields())
            : await this.create()
        removeStored(this.draftKey)
        this.$emit('saved', defect)
      })
      if (!done) this.isSaving = false
    },

    async create() {
      const defect = await createDefect(this.projectKey, this.fields())
      // Свои файлы — после создания: загрузить их можно только к существующему дефекту
      for (const file of this.newFiles) {
        try {
          await uploadDefectAttachment(this.projectKey, defect.number, file)
        } catch (error) {
          this.$toast.error(TOAST.TITLES.DEFECTS.UPLOAD_ERROR, `${file.name}: ${getErrorMessage(error)}`)
        }
      }
      return defect
    },

    cancel() {
      if (!this.isEdit) removeStored(this.draftKey)
      this.$emit('cancel')
    },
  },
}
</script>

<style scoped>
/* Размеры и цвета — из макетов M3/M4 */
.form {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.form__head {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 24px 32px 18px;
  border-bottom: 1px solid var(--border);
}

.form__title {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  letter-spacing: -.015em;
}

.form__subtitle,
.hint {
  font-size: 12.5px;
  color: var(--fg-muted);
}

.form__message {
  margin: auto;
  color: var(--fg-muted);
}

.form__body {
  flex: 1;
  display: flex;
  gap: 32px;
  min-height: 0;
  padding: 22px 32px 32px;
  overflow-y: auto;
}

.form__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}

.form__side {
  display: flex;
  flex-direction: column;
  gap: 18px;
  flex-shrink: 0;
  width: 320px;
}

.field-block {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

.field-block__label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--fg);
}

.required {
  margin-left: -2px;
  color: var(--run-failed-fg);
}

.badge {
  padding: 1px 7px;
  border-radius: 9px;
  background: var(--brand-soft);
  font-size: 11.5px;
  font-weight: 400;
  color: var(--brand-fill);
}

.form__area {
  min-height: 64px;
  font-size: var(--text-ui);
  field-sizing: content;
  resize: none;
}

.form__pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.form__pair--tight {
  gap: 8px;
}

.form__mono {
  font-family: var(--font-mono);
  font-size: var(--text-mono);
}

.banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 8px;
  background: var(--brand-soft);
  font-size: 13.5px;
  color: var(--brand);
}

.banner svg {
  flex-shrink: 0;
  width: 14px;
  height: 14px;
}

.banner__text {
  flex: 1;
}

.banner__text b {
  font-family: var(--font-mono);
  font-size: 12.5px;
  font-weight: 400;
}

.banner .link-btn {
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}

.steps {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.steps__row {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr) auto auto;
  gap: 6px;
  align-items: center;
}

.steps__num {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: var(--fg-icon);
}

.steps__add {
  align-self: flex-start;
  margin-left: 26px;
  font-size: 13.5px;
}

.files {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.files__chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 6px 0 10px;
  border: 1px solid var(--border-field);
  border-radius: var(--r-md);
  font-size: 13px;
}

.files__chip svg,
.files__drop svg {
  width: 14px;
  height: 14px;
  color: var(--fg-muted);
}

.files__remove,
.link-chip__remove {
  display: flex;
  padding: 2px;
  border: 0;
  background: none;
  color: var(--fg-icon);
  cursor: pointer;
}

.files__remove:hover,
.link-chip__remove:hover {
  color: var(--st-failed);
}

.files__remove svg,
.link-chip__remove svg {
  width: 12px;
  height: 12px;
}

.files__drop {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 300px;
  height: 42px;
  border: 1px dashed var(--border-dashed);
  border-radius: var(--r-md);
  font-size: 13px;
  color: var(--fg-muted);
}

.files__drop--over {
  border-color: var(--brand-fill);
  background: var(--brand-soft);
}

.link-chip {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  height: 32px;
  padding: 0 6px 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  font-size: 13px;
}

.link-chip > svg {
  flex-shrink: 0;
  width: 13px;
  height: 13px;
  color: var(--fg-icon);
}

.link-chip__code {
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--brand-fill);
}

.link-chip__text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.field-block > .link-btn {
  align-self: flex-start;
  font-size: 13px;
}

.author {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
}

.form__foot {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 32px;
  border-top: 1px solid var(--border);
  background: var(--bg-muted);
}

.form__status {
  font-size: 12.5px;
  color: var(--fg-muted);
}

.form__spacer {
  flex: 1;
}

.form__foot .btn,
.form__foot .btn-primary {
  height: 34px;
  font-size: 13.5px;
}
</style>
