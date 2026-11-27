<template>
  <BaseModal :title="element.title" :width="640" @close="$emit('close')">
    <div class="picker">

      <template v-if="isFilter">
        <div class="picker__row">
          <label class="picker__field">
            <span class="field-label">Какие дефекты</span>
            <SelectField v-model="defectStatus" :options="DEFECT_FILTERS" aria-label="Какие дефекты"/>
          </label>
        </div>
      </template>

      <template v-else>
        <SearchInput v-model="search" small autofocus placeholder="Номер или название"/>
        <div class="picker__list">
          <p v-if="isLoading" class="picker__message">Загружаем…</p>
          <p v-else-if="!rows.length" class="picker__message">Ничего не нашли</p>
          <button v-for="row in shownRows" :key="row.key" class="picker__item" type="button" @click="$emit('pick', row.pick)">
            <span v-if="row.code" class="picker__code">{{ row.code }}</span>
            <span class="picker__title">{{ row.title }}</span>
            <span v-if="row.note" class="picker__note">{{ row.note }}</span>
          </button>
          <p v-if="rows.length > shownRows.length" class="picker__message">Показаны первые {{ shownRows.length }} — уточните поиск</p>
        </div>
      </template>
    </div>

    <template #footer>
      <button class="btn" type="button" @click="$emit('close')">Отмена</button>
      <button v-if="isFilter" class="btn-primary" type="button" @click="$emit('pick', filterPick)"><CheckSmallIcon/>Вставить</button>
    </template>
  </BaseModal>
</template>

<script>
import {listDefectEmbeds} from "@/api/wiki";
import {getErrorMessage} from "@/api/http";
import {DEFECT_STATUSES, defectCode} from "@/utils/defects";
import {TOAST} from "@/utils/consts";
import {TMS_ELEMENTS} from "@/components/wiki/editor/commands";
import BaseModal from "@/components/BaseModal.vue";
import SearchInput from "@/components/SearchInput.vue";
import SelectField from "@/components/SelectField.vue";
import CheckSmallIcon from "@/components/Icons/CheckSmallIcon.vue";

const SHOWN_MAX = 50
const DEFECT_FILTERS = Object.freeze([{ value: 'open', label: 'Открытые' }, { value: 'all', label: 'Все' }])

/**
 * Что именно вставить как элемент TMS: дефект — выбор из списка с поиском;
 * список дефектов — по фильтру. pick — { node, attrs } для вставки в документ
 */
export default {
  name: 'TmsPickerModal',
  components: {BaseModal, SearchInput, SelectField, CheckSmallIcon},
  emits: ['pick', 'close'],

  props: {
    projectKey: { type: String, required: true },
    type: { type: String, required: true },
  },

  data() {
    return {
      search: '',
      items: [],
      isLoading: true,
      defectStatus: 'open',
      DEFECT_FILTERS,
    }
  },

  computed: {
    element() {
      return TMS_ELEMENTS.find((element) => element.type === this.type)
    },

    isFilter() {
      return this.type === 'defects'
    },

    allRows() {
      return this.items.map((defect) => ({ key: defect.number, code: defectCode(defect.number), title: defect.title, note: DEFECT_STATUSES[defect.status],
            pick: { node: 'tmsDefect', attrs: { number: defect.number, label: defect.title } } }))
    },

    rows() {
      const text = this.search.trim().toLowerCase()
      return text ? this.allRows.filter((row) => `${row.code ?? ''} ${row.title}`.toLowerCase().includes(text)) : this.allRows
    },

    shownRows() {
      return this.rows.slice(0, SHOWN_MAX)
    },

    filterPick() {
      const label = this.defectStatus === 'open' ? 'Открытые дефекты' : 'Все дефекты'
      return { node: 'tmsDefects', attrs: { status: this.defectStatus, label } }
    },
  },

  created() {
    this.load()
  },

  methods: {
    async load() {
      if (this.isFilter) return
      try {
        this.items = await listDefectEmbeds(this.projectKey)
      } catch (error) {
        this.$toast.error(TOAST.TITLES.WIKI.LOAD_ERROR, getErrorMessage(error))
      } finally {
        this.isLoading = false
      }
    },
  },
}
</script>

<style scoped>
.picker {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.picker__row {
  display: flex;
  gap: 12px;
}

.picker__field {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.picker__hint {
  font-size: 12.5px;
  color: var(--fg-muted);
}

.picker__list {
  display: flex;
  flex-direction: column;
  height: 340px;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
}

.picker__item {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 12px;
  min-height: 38px;
  padding: 0 12px;
  border: 0;
  border-bottom: 1px solid var(--border-faint);
  background: none;
  font: inherit;
  font-size: var(--text-xs);
  text-align: left;
  color: var(--fg);
  cursor: pointer;
}

.picker__item:hover {
  background: var(--brand-soft);
}

.picker__code {
  flex-shrink: 0;
  min-width: 72px;
  font-family: var(--font-mono);
  font-size: 12.5px;
  color: var(--brand-fill);
}

.picker__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.picker__note {
  flex-shrink: 0;
  font-size: 12.5px;
  color: var(--fg-muted);
}

.picker__message {
  margin: 0;
  padding: 12px;
  font-size: var(--text-xs);
  color: var(--fg-muted);
}
</style>
