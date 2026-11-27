<template>
  <div class="attachments">
    <div
        v-if="canEdit && !tiles"
        class="dropzone"
        :class="{ 'dropzone--over': isOver }"
        @dragover.prevent="isOver = true"
        @dragleave="isOver = false"
        @drop.prevent="onDrop"
    >
      <PaperclipIcon/>
      <span>
        Перетащите файлы сюда или
        <button class="link-btn" type="button" @click="$refs.file.click()">выберите на компьютере</button>
      </span>
      <input ref="file" type="file" multiple hidden @change="onPick">
    </div>

    <ul class="files" :class="{ 'files--tiles': tiles }">
      <li v-for="upload in uploads" :key="upload.id" class="file file--uploading">
        <span class="file__preview"><FileIcon/></span>
        <span class="file__text">
          <span class="file__name">{{ upload.name }}</span>
          <span class="file__meta">Загружается… {{ Math.round(upload.progress * 100) }}%</span>
        </span>
      </li>

      <li v-for="attachment in attachments" :key="attachment.id" class="file">
        <a class="file__preview" :href="openUrl(attachment)" target="_blank" rel="noopener">
          <img v-if="isImage(attachment)" :src="openUrl(attachment)" alt="" loading="lazy">
          <span v-else-if="tiles" class="file__ext">{{ extensionOf(attachment) }}</span>
          <FileIcon v-else/>
        </a>
        <span class="file__text">
          <a class="file__name" :href="openUrl(attachment)" target="_blank" rel="noopener">{{ attachment.fileName }}</a>
          <span class="file__meta">
            {{ formatSize(attachment.size) }}
            <template v-if="!tiles">
              <template v-if="attachment.uploadedBy"> · {{ shortName(attachment.uploadedBy) }}</template>
              · {{ dayMonthShort(attachment.createdAt) }}
            </template>
          </span>
        </span>
        <a class="icon-btn file__download" :href="downloadUrl(attachment)" title="Скачать" aria-label="Скачать"><DownloadIcon/></a>
        <button v-if="canEdit" class="icon-btn file__remove" type="button" title="Удалить" aria-label="Удалить" @click="removing = attachment">
          <TrashIcon/>
        </button>
      </li>

      <!-- Плитками «Добавить» — последняя плитка вместо полосы сверху (макет M2) -->
      <li
          v-if="canEdit && tiles"
          class="file file--add"
          :class="{ 'dropzone--over': isOver }"
          @dragover.prevent="isOver = true"
          @dragleave="isOver = false"
          @drop.prevent="onDrop"
      >
        <button class="file__add" type="button" @click="$refs.file.click()"><PaperclipIcon/>Добавить</button>
      </li>
    </ul>
    <input v-if="canEdit && tiles" ref="file" type="file" multiple hidden @change="onPick">

    <p v-if="isLoaded && !attachments.length && !uploads.length && !(canEdit && tiles)" class="attachments__empty">Вложений пока нет</p>

    <ConfirmModal
        v-if="removing"
        title="Удалить вложение?"
        confirm-label="Удалить"
        danger
        :busy="isBusy"
        @confirm="remove"
        @close="removing = null"
    >
      <p>Файл <b>{{ removing.fileName }}</b> удалится без возможности восстановления.</p>
    </ConfirmModal>
  </div>
</template>

<script>
import {assetUrl, getErrorMessage} from "@/api/http";
import {TOAST} from "@/utils/consts";
import {shortName} from "@/utils/user";
import {dayMonthShort} from "@/utils/date";
import {formatSize} from "@/utils/format";
import ConfirmModal from "@/components/ConfirmModal.vue";
import PaperclipIcon from "@/components/Icons/PaperclipIcon.vue";
import FileIcon from "@/components/Icons/FileIcon.vue";
import DownloadIcon from "@/components/Icons/DownloadIcon.vue";
import TrashIcon from "@/components/Icons/TrashIcon.vue";

// Эти картинки сервер отдаёт для просмотра в браузере; остальное — только скачиванием
const PREVIEW_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']

let uploadSeq = 0

/**
 * Вложения сценария или дефекта: любые файлы любого размера. Ссылки на файлы подписаны сервером и живут час.
 * api: { list(), upload(file, onProgress), remove(id) }; tiles — плитками, как вложения дефекта (макет M2)
 */
export default {
  name: 'AttachmentList',
  components: {ConfirmModal, PaperclipIcon, FileIcon, DownloadIcon, TrashIcon},
  emits: ['count'],

  props: {
    api: { type: Object, required: true },
    canEdit: { type: Boolean, default: false },
    tiles: { type: Boolean, default: false },
  },

  data() {
    return { attachments: [], uploads: [], isLoaded: false, isOver: false, removing: null, isBusy: false }
  },

  created() {
    this.load()
  },

  methods: {
    formatSize,
    shortName,
    dayMonthShort,

    isImage(attachment) {
      return PREVIEW_TYPES.includes(attachment.mimeType)
    },

    openUrl(attachment) {
      return assetUrl(attachment.url)
    },

    downloadUrl(attachment) {
      return assetUrl(`${attachment.url}?download`)
    },

    // «CSV» на плитке без картинки
    extensionOf(attachment) {
      const dot = attachment.fileName.lastIndexOf('.')
      return dot > 0 ? attachment.fileName.slice(dot + 1, dot + 5).toUpperCase() : 'ФАЙЛ'
    },

    async load() {
      try {
        this.attachments = await this.api.list()
        this.isLoaded = true
        this.$emit('count', this.attachments.length)
      } catch (error) {
        this.$toast.error(TOAST.TITLES.ATTACHMENTS.LOAD_ERROR, getErrorMessage(error))
      }
    },

    onPick(event) {
      this.uploadAll([...event.target.files])
      event.target.value = ''
    },

    onDrop(event) {
      this.isOver = false
      this.uploadAll([...event.dataTransfer.files])
    },

    // По одному: большой файл не мешает остальным, а прогресс понятен
    async uploadAll(files) {
      for (const file of files) {
        this.uploads.push({ id: ++uploadSeq, name: file.name, progress: 0 })
        // Берём из массива: это реактивная обёртка, прогресс на ней перерисует строку
        const upload = this.uploads.at(-1)
        try {
          const attachment = await this.api.upload(file, (progress) => {
            upload.progress = progress
          })
          this.attachments.push(attachment)
          this.$emit('count', this.attachments.length)
        } catch (error) {
          this.$toast.error(TOAST.TITLES.ATTACHMENTS.UPLOAD_ERROR, `${file.name}: ${getErrorMessage(error)}`)
        } finally {
          this.uploads = this.uploads.filter((item) => item.id !== upload.id)
        }
      }
    },

    async remove() {
      this.isBusy = true
      try {
        await this.api.remove(this.removing.id)
        this.attachments = this.attachments.filter((attachment) => attachment.id !== this.removing.id)
        this.$emit('count', this.attachments.length)
        this.removing = null
      } catch (error) {
        this.$toast.error(TOAST.TITLES.ATTACHMENTS.ACTION_ERROR, getErrorMessage(error))
      } finally {
        this.isBusy = false
      }
    },
  },
}
</script>

<style scoped>
.attachments {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.dropzone {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 20px;
  border: 1px dashed var(--border-dashed);
  border-radius: 8px;
  font-size: var(--text-sm);
  color: var(--fg-muted);
}

.dropzone--over {
  border-color: var(--brand-fill);
  background: var(--brand-soft);
}

.dropzone svg {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  color: var(--fg-icon);
}

.files {
  margin: 0;
  padding: 0;
  list-style: none;
}

.file {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-top: 1px solid var(--border-soft);
}

.file:first-child {
  border-top: 0;
}

.file--uploading {
  opacity: .7;
}

.file__preview {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  width: 40px;
  height: 40px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--bg-muted);
  color: var(--fg-icon);
}

.file__preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.file__preview svg {
  width: 18px;
  height: 18px;
}

.file__text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.file__name {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: var(--text-ui);
  color: var(--fg);
  text-decoration: none;
}

a.file__name:hover {
  color: var(--brand);
  text-decoration: underline;
}

.file__meta {
  font-size: var(--text-xs);
  color: var(--fg-muted);
}

/* ===== Плитками (макет M2) ===== */
.files--tiles {
  display: grid;
  grid-template-columns: repeat(auto-fill, 170px);
  gap: 12px;
}

.files--tiles .file {
  position: relative;
  flex-direction: column;
  align-items: stretch;
  gap: 0;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
}

.files--tiles .file__preview {
  width: 100%;
  height: 74px;
  border: 0;
  border-bottom: 1px solid var(--border-soft);
  border-radius: 0;
  text-decoration: none;
}

.file__ext {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--fg-muted);
}

.files--tiles .file__text {
  padding: 8px 10px 10px;
}

.files--tiles .file__name {
  font-size: 13px;
}

.files--tiles .file__meta {
  font-size: 11.5px;
}

.files--tiles .file__download {
  display: none;
}

.files--tiles .file__remove {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 26px;
  height: 26px;
  background: var(--bg);
  visibility: hidden;
}

.files--tiles .file:hover .file__remove {
  visibility: visible;
}

.files--tiles .file--add {
  min-height: 120px;
  border-style: dashed;
  border-color: var(--border-dashed);
}

.file__add {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 0;
  background: none;
  font: inherit;
  font-size: 13px;
  color: var(--fg-muted);
  cursor: pointer;
}

.file__add:hover {
  color: var(--fg);
}

.file__add svg {
  width: 16px;
  height: 16px;
}

.attachments__empty {
  margin: 0;
  color: var(--fg-muted);
}
</style>
