<template>
  <BaseModal title="История версий" :width="1040" @close="$emit('close')">
    <div class="history">
      <ol class="history__list">
        <li v-for="item in versions" :key="item.version">
          <button class="history__item" :class="{ 'history__item--active': item.version === selected?.version }" type="button" @click="select(item.version)">
            <span class="history__head">
              <span class="history__version">Версия {{ item.version }}</span>
              <span class="history__when">{{ dateTimeShort(item.createdAt) }}</span>
            </span>
            <span v-if="item.changeNote" class="history__note">{{ item.changeNote }}</span>
            <span v-if="item.author" class="history__author"><UserAvatar :user="item.author" :size="18"/>{{ shortName(item.author) }}</span>
          </button>
        </li>
        <li v-if="isLoaded && !versions.length" class="history__empty">Страницу ещё не публиковали</li>
      </ol>

      <div class="history__preview">
        <template v-if="selected">
          <div class="history__modes" role="tablist">
            <button
                v-for="item in MODES"
                :key="item.key"
                class="history__mode"
                :class="{ 'history__mode--active': mode === item.key }"
                type="button"
                role="tab"
                :aria-selected="mode === item.key"
                @click="mode = item.key"
            >{{ item.label }}</button>
          </div>
          <WikiVersionDiff v-if="mode === 'diff'" :before="previous" :after="selected"/>
          <template v-else>
            <h2 class="history__title">{{ selected.title }}</h2>
            <WikiContent :key="selected.version" :project-key="projectKey" :doc="selected.content" :attachments="attachments"/>
          </template>
        </template>
        <p v-else class="history__empty">{{ isLoaded ? 'Выберите версию слева' : 'Загружаем…' }}</p>
      </div>
    </div>
  </BaseModal>
</template>

<script>
import {getWikiVersion, listWikiVersions} from "@/api/wiki";
import {getErrorMessage} from "@/api/http";
import {TOAST} from "@/utils/consts";
import {dateTimeShort} from "@/utils/date";
import {shortName} from "@/utils/user";
import BaseModal from "@/components/BaseModal.vue";
import UserAvatar from "@/components/UserAvatar.vue";
import WikiContent from "@/components/wiki/WikiContent.vue";
import WikiVersionDiff from "@/components/wiki/WikiVersionDiff.vue";

const MODES = [
  { key: 'diff', label: 'Изменения' },
  { key: 'text', label: 'Текст версии' },
]

/** «История версий» страницы вики: опубликованные версии от новых к старым; у выбранной — что изменилось по сравнению с предыдущей или её текст */
export default {
  name: 'WikiHistoryModal',
  components: {BaseModal, UserAvatar, WikiContent, WikiVersionDiff},
  emits: ['close'],

  props: {
    projectKey: { type: String, required: true },
    pageId: { type: Number, required: true },
    /** Вложения страницы — картинки из старых версий, пока их не удалили */
    attachments: { type: Array, default: () => [] },
  },

  data() {
    return { MODES, mode: 'diff', versions: [], selected: null, previous: null, isLoaded: false, cache: new Map() }
  },

  async created() {
    try {
      this.versions = await listWikiVersions(this.projectKey, this.pageId)
      if (this.versions.length) await this.select(this.versions[0].version)
    } catch (error) {
      this.$toast.error(TOAST.TITLES.WIKI.LOAD_ERROR, getErrorMessage(error))
    } finally {
      this.isLoaded = true
    }
  },

  methods: {
    dateTimeShort,
    shortName,

    // Выбранная и предыдущая версии: изменения считаются между ними
    async select(version) {
      try {
        const index = this.versions.findIndex((item) => item.version === version)
        const before = this.versions[index + 1]?.version ?? null
        const [selected, previous] = await Promise.all([this.load(version), before === null ? null : this.load(before)])
        this.selected = selected
        this.previous = previous
      } catch (error) {
        this.$toast.error(TOAST.TITLES.WIKI.LOAD_ERROR, getErrorMessage(error))
      }
    },

    async load(version) {
      if (!this.cache.has(version)) this.cache.set(version, await getWikiVersion(this.projectKey, this.pageId, version))
      return this.cache.get(version)
    },
  },
}
</script>

<style scoped>
.history {
  display: flex;
  gap: 24px;
  height: min(640px, 70vh);
}

.history__list {
  flex-shrink: 0;
  width: 280px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
  border-right: 1px solid var(--border-soft);
}

.history__item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
  padding: 10px 12px;
  border: 0;
  border-bottom: 1px solid var(--border-faint);
  background: none;
  font: inherit;
  text-align: left;
  color: var(--fg);
  cursor: pointer;
}

.history__item:hover {
  background: var(--bg-muted);
}

.history__item--active,
.history__item--active:hover {
  background: var(--brand-soft);
  box-shadow: inset 2px 0 0 var(--brand-fill);
}

.history__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.history__version {
  font-size: var(--text-xs);
  font-weight: 500;
}

.history__when {
  font-size: 12px;
  white-space: nowrap;
  color: var(--fg-muted);
}

.history__note {
  font-size: 12.5px;
  color: var(--fg-secondary);
}

.history__author {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--fg-muted);
}

.history__preview {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  padding-right: 8px;
}

.history__modes {
  display: flex;
  gap: 6px;
  margin-bottom: 18px;
}

.history__mode {
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: 14px;
  background: var(--bg);
  box-shadow: inset 0 0 0 1px var(--border-field);
  font: inherit;
  font-size: 13px;
  color: var(--fg-label);
  cursor: pointer;
}

.history__mode--active,
.history__mode--active:hover {
  background: var(--brand-soft);
  box-shadow: none;
  font-weight: 500;
  color: var(--brand-fill);
}

.history__title {
  margin: 0 0 16px;
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -.015em;
}

.history__empty {
  margin: 0;
  padding: 12px;
  font-size: var(--text-xs);
  color: var(--fg-muted);
}
</style>
