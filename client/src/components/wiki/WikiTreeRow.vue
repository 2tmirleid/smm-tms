<template>
  <div
      class="wiki-row"
      :class="{
        'wiki-row--section': isSection,
        'wiki-row--selected': selected,
        [`wiki-row--drop-${dropZone}`]: dropZone,
        'wiki-row--dragging': dragging,
      }"
      :data-key="row.key"
      role="treeitem"
      :aria-level="row.depth + 1"
      :aria-selected="selected"
      :aria-expanded="isSection ? row.open : undefined"
  >
    <span v-for="level in row.depth" :key="level" class="wiki-row__guide" aria-hidden="true"></span>

    <template v-if="isSection">
      <button class="wiki-row__chevron" type="button" tabindex="-1" :aria-label="row.open ? 'Свернуть' : 'Развернуть'" @click.stop="$emit('toggle')">
        <ChevronDownIcon v-if="row.open"/>
        <ChevronRightIcon v-else/>
      </button>
      <BookIcon class="wiki-row__book"/>
      <span class="wiki-row__title">{{ row.section.name }}</span>

      <DropdownMenu v-if="canWrite" align="right" class="wiki-row__menu">
        <template #trigger="{ toggle, open }">
          <button
              class="wiki-row__more"
              :class="{ 'wiki-row__more--open': open }"
              type="button"
              tabindex="-1"
              aria-label="Действия с разделом"
              @click.stop="toggle"
          >
            <MoreIcon/>
          </button>
        </template>
        <button class="dropdown__item" type="button" @click="$emit('create-page')"><FileIcon/>Новая страница</button>
        <button class="dropdown__item" type="button" @click="$emit('create-section')"><BookIcon/>Новый раздел внутри</button>
        <div class="dropdown__divider"></div>
        <button class="dropdown__item" type="button" @click="$emit('rename')"><PencilIcon/>Переименовать</button>
        <button class="dropdown__item dropdown__item--danger" type="button" @click="$emit('delete')"><TrashIcon/>Удалить</button>
      </DropdownMenu>
      <span class="wiki-row__count">{{ row.count }}</span>
    </template>

    <template v-else>
      <FileIcon class="wiki-row__file"/>
      <span class="wiki-row__title">{{ row.page.title }}</span>
      <span v-if="row.page.status === 'draft'" class="wiki-row__draft">черновик</span>
      <ClockIcon v-else-if="row.page.status === 'review'" class="wiki-row__status wiki-row__status--review" aria-label="Пора проверить"/>
      <WarningIcon v-else-if="row.page.status === 'outdated'" class="wiki-row__status wiki-row__status--outdated" aria-label="Устарело"/>
    </template>
  </div>
</template>

<script>
import DropdownMenu from "@/components/DropdownMenu.vue";
import BookIcon from "@/components/Icons/BookIcon.vue";
import FileIcon from "@/components/Icons/FileIcon.vue";
import ClockIcon from "@/components/Icons/ClockIcon.vue";
import WarningIcon from "@/components/Icons/WarningIcon.vue";
import ChevronDownIcon from "@/components/Icons/ChevronDownIcon.vue";
import ChevronRightIcon from "@/components/Icons/ChevronRightIcon.vue";
import MoreIcon from "@/components/Icons/MoreIcon.vue";
import PencilIcon from "@/components/Icons/PencilIcon.vue";
import TrashIcon from "@/components/Icons/TrashIcon.vue";

/** Строка дерева вики: раздел (раскрывается, меню действий) или страница со статусом актуальности */
export default {
  name: 'WikiTreeRow',
  components: {DropdownMenu, BookIcon, FileIcon, ClockIcon, WarningIcon, ChevronDownIcon, ChevronRightIcon, MoreIcon, PencilIcon, TrashIcon},
  emits: ['toggle', 'create-page', 'create-section', 'rename', 'delete'],

  props: {
    /** Строка из buildWikiRows: { kind: 'section' | 'page', depth, … } */
    row: { type: Object, required: true },
    selected: { type: Boolean, default: false },
    /** Куда упадёт перетаскиваемое: 'before' | 'after' | 'inside' */
    dropZone: { type: String, default: null },
    dragging: { type: Boolean, default: false },
    canWrite: { type: Boolean, default: false },
  },

  computed: {
    isSection() {
      return this.row.kind === 'section'
    },
  },
}
</script>

<style scoped>
/* Размеры и цвета — из макетов N1/N2 */
.wiki-row {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 31px;
  padding: 0 16px 0 14px;
  cursor: pointer;
  user-select: none;
}

.wiki-row--section {
  height: 32px;
}

.wiki-row:hover {
  background: var(--bg-muted);
}

.wiki-row--selected,
.wiki-row--selected:hover {
  background: var(--brand-soft);
  box-shadow: inset 2px 0 0 var(--brand-fill);
}

/* Подсказка, куда упадёт перетаскиваемое — как в дереве сценариев */
.wiki-row--drop-before { box-shadow: inset 0 2px 0 var(--brand-fill); }
.wiki-row--drop-after { box-shadow: inset 0 -2px 0 var(--brand-fill); }
.wiki-row--dragging { opacity: .45; }
.wiki-row--drop-inside { background: var(--brand-soft); box-shadow: inset 0 0 0 1px var(--brand-line); }

/* Направляющая уровня: 20px с линией по центру */
.wiki-row__guide {
  flex-shrink: 0;
  align-self: stretch;
  width: 20px;
  background: linear-gradient(var(--wiki-guide), var(--wiki-guide)) no-repeat center / 1px 100%;
}

.wiki-row__chevron {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--fg-icon);
  cursor: pointer;
}

.wiki-row__chevron svg {
  width: 14px;
  height: 14px;
  stroke-width: 2;
}

.wiki-row__book {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  color: var(--fg-muted);
}

.wiki-row__file {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  color: var(--fg-icon);
}

.wiki-row__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: var(--text-xs);
  color: var(--fg-strong-2);
}

.wiki-row--section .wiki-row__title {
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--fg);
}

.wiki-row--selected .wiki-row__title {
  font-weight: 500;
  color: var(--fg);
}

.wiki-row__count {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--st-draft);
}

.wiki-row__draft {
  flex-shrink: 0;
  font-size: 11px;
  color: var(--fg-icon);
}

.wiki-row__status {
  flex-shrink: 0;
  width: 14px;
  height: 14px;
}

.wiki-row__status--review { color: var(--run-blocked); }
.wiki-row__status--outdated { color: var(--run-failed); }

.wiki-row__more {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: var(--r-ctrl);
  background: none;
  color: var(--fg-icon);
  cursor: pointer;
  visibility: hidden;
}

.wiki-row:hover .wiki-row__more,
.wiki-row__more--open {
  visibility: visible;
}

.wiki-row__more:hover,
.wiki-row__more--open {
  background: var(--bg-selected);
  color: var(--fg);
}

.wiki-row__more svg {
  width: 16px;
  height: 16px;
}
</style>
