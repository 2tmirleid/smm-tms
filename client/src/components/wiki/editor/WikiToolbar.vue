<template>
  <div class="toolbar" role="toolbar" aria-label="Форматирование">
    <DropdownMenu>
      <template #trigger="{ toggle }">
        <button class="toolbar__block" type="button" @click="toggle">{{ blockLabel }}<ChevronDownIcon/></button>
      </template>
      <button v-for="block in BLOCKS" :key="block.id" class="dropdown__item" type="button" @click="setBlock(block)">
        <CheckSmallIcon :style="{ visibility: currentBlock === block ? 'visible' : 'hidden' }"/>{{ block.label }}
      </button>
    </DropdownMenu>
    <span class="toolbar__sep"></span>

    <button v-for="tool in MARKS" :key="tool.mark" class="toolbar__btn" :class="{ 'toolbar__btn--on': editor.isActive(tool.mark) }"
            type="button" :title="tool.title" :aria-label="tool.title" :aria-pressed="editor.isActive(tool.mark)" @click="tool.run(chain())">
      <component :is="tool.icon"/>
    </button>
    <span class="toolbar__sep"></span>

    <button v-for="tool in LISTS" :key="tool.node" class="toolbar__btn" :class="{ 'toolbar__btn--on': editor.isActive(tool.node) }"
            type="button" :title="tool.title" :aria-label="tool.title" :aria-pressed="editor.isActive(tool.node)" @click="tool.run(chain())">
      <component :is="tool.icon"/>
    </button>
    <span class="toolbar__sep"></span>

    <button class="toolbar__btn" :class="{ 'toolbar__btn--on': editor.isActive('link') }" type="button" title="Ссылка" aria-label="Ссылка" @click="$emit('link')">
      <LinkIcon/>
    </button>
    <DropdownMenu v-if="editor.isActive('table')">
      <template #trigger="{ toggle }">
        <button class="toolbar__btn toolbar__btn--on" type="button" title="Действия с таблицей" aria-label="Действия с таблицей" @click="toggle"><TableIcon/></button>
      </template>
      <button v-for="action in TABLE_ACTIONS" :key="action.label" class="dropdown__item" :class="{ 'dropdown__item--danger': action.danger }" type="button"
              @click="action.run(chain())">
        {{ action.label }}
      </button>
    </DropdownMenu>
    <button v-else class="toolbar__btn" type="button" title="Таблица" aria-label="Таблица" @click="chain().insertTable(TABLE_SIZE).run()"><TableIcon/></button>
    <button v-if="editor.isActive('table')" class="toolbar__block" type="button"
            title="Добавить строку под текущей" @mousedown.prevent @click="chain().addRowAfter().run()">
      <PlusIcon/> Строка
    </button>
    <button class="toolbar__btn" :class="{ 'toolbar__btn--on': editor.isActive('codeBlock') }" type="button" title="Код" aria-label="Код"
            @click="chain().toggleCodeBlock().run()">
      <CodeIcon/>
    </button>
    <button class="toolbar__btn" type="button" title="Выноска «Инфо»" aria-label="Выноска" @click="insertCallout(chain(), 'info').run()"><InfoIcon/></button>
    <button class="toolbar__btn" type="button" title="Картинка" aria-label="Картинка" @click="$emit('image')"><ImageIcon/></button>
    <span v-if="tms" class="toolbar__sep"></span>

    <DropdownMenu v-if="tms">
      <template #trigger="{ toggle }">
        <button class="toolbar__tms" type="button" @click="toggle"><CubeIcon/>Элемент TMS<ChevronDownIcon/></button>
      </template>
      <button v-for="element in TMS_ELEMENTS" :key="element.type" class="dropdown__item dropdown__item--rich" type="button" @click="$emit('tms', element.type)">
        <component :is="element.icon"/>
        <span>{{ element.title }}<span v-if="element.hint" class="dropdown__hint">{{ element.hint }}</span></span>
      </button>
    </DropdownMenu>
    <span class="toolbar__sep"></span>

    <button class="toolbar__btn" type="button" title="Отменить (Ctrl+Z)" aria-label="Отменить" :disabled="!editor.can().undo()" @click="chain().undo().run()">
      <UndoIcon/>
    </button>
  </div>
</template>

<script>
import {markRaw} from "vue";
import {insertCallout, TABLE_SIZE, TMS_ELEMENTS} from "@/components/wiki/editor/commands";
import DropdownMenu from "@/components/DropdownMenu.vue";
import BoldIcon from "@/components/Icons/BoldIcon.vue";
import CheckSmallIcon from "@/components/Icons/CheckSmallIcon.vue";
import ChevronDownIcon from "@/components/Icons/ChevronDownIcon.vue";
import CodeIcon from "@/components/Icons/CodeIcon.vue";
import CubeIcon from "@/components/Icons/CubeIcon.vue";
import ImageIcon from "@/components/Icons/ImageIcon.vue";
import InfoIcon from "@/components/Icons/InfoIcon.vue";
import ItalicIcon from "@/components/Icons/ItalicIcon.vue";
import LinkIcon from "@/components/Icons/LinkIcon.vue";
import ListIcon from "@/components/Icons/ListIcon.vue";
import OrderedListIcon from "@/components/Icons/OrderedListIcon.vue";
import PlusIcon from "@/components/Icons/PlusIcon.vue";
import StrikeIcon from "@/components/Icons/StrikeIcon.vue";
import TableIcon from "@/components/Icons/TableIcon.vue";
import TaskListIcon from "@/components/Icons/TaskListIcon.vue";
import UnderlineIcon from "@/components/Icons/UnderlineIcon.vue";
import UndoIcon from "@/components/Icons/UndoIcon.vue";

const BLOCKS = Object.freeze([
  { id: 'paragraph', label: 'Абзац', level: null },
  { id: 'h2', label: 'Заголовок', level: 2 },
  { id: 'h3', label: 'Подзаголовок', level: 3 },
])

const MARKS = Object.freeze([
  { mark: 'bold', title: 'Жирный (Ctrl+B)', icon: markRaw(BoldIcon), run: (chain) => chain.toggleBold().run() },
  { mark: 'italic', title: 'Курсив (Ctrl+I)', icon: markRaw(ItalicIcon), run: (chain) => chain.toggleItalic().run() },
  { mark: 'underline', title: 'Подчёркнутый (Ctrl+U)', icon: markRaw(UnderlineIcon), run: (chain) => chain.toggleUnderline().run() },
  { mark: 'strike', title: 'Зачёркнутый', icon: markRaw(StrikeIcon), run: (chain) => chain.toggleStrike().run() },
])

const LISTS = Object.freeze([
  { node: 'bulletList', title: 'Список', icon: markRaw(ListIcon), run: (chain) => chain.toggleBulletList().run() },
  { node: 'orderedList', title: 'Нумерованный список', icon: markRaw(OrderedListIcon), run: (chain) => chain.toggleOrderedList().run() },
  { node: 'taskList', title: 'Чек-лист', icon: markRaw(TaskListIcon), run: (chain) => chain.toggleTaskList().run() },
])

const TABLE_ACTIONS = Object.freeze([
  { label: 'Строка снизу', run: (chain) => chain.addRowAfter().run() },
  { label: 'Столбец справа', run: (chain) => chain.addColumnAfter().run() },
  { label: 'Удалить строку', run: (chain) => chain.deleteRow().run() },
  { label: 'Удалить столбец', run: (chain) => chain.deleteColumn().run() },
  { label: 'Удалить таблицу', danger: true, run: (chain) => chain.deleteTable().run() },
])

/** Панель форматирования редактора вики (макет N3). Ссылку, картинку и элемент TMS выбирает хозяин редактора */
export default {
  name: 'WikiToolbar',
  components: {
    DropdownMenu, CheckSmallIcon, ChevronDownIcon, CodeIcon, CubeIcon, ImageIcon, InfoIcon, LinkIcon, PlusIcon, TableIcon, UndoIcon,
  },
  emits: ['link', 'image', 'tms'],

  props: {
    /** Editor из @tiptap/vue-3: его состояние реактивно, isActive пересчитывается сам */
    editor: { type: Object, required: true },
    /** Кнопка «Элемент TMS»: «Участнику» её не показываем */
    tms: { type: Boolean, default: true },
  },

  data() {
    return { BLOCKS, MARKS, LISTS, TABLE_ACTIONS, TABLE_SIZE, TMS_ELEMENTS }
  },

  computed: {
    currentBlock() {
      return BLOCKS.find((block) => block.level && this.editor.isActive('heading', { level: block.level })) ?? BLOCKS[0]
    },

    blockLabel() {
      return this.currentBlock.label
    },
  },

  methods: {
    insertCallout,

    chain() {
      return this.editor.chain().focus()
    },

    setBlock(block) {
      if (block.level) this.chain().setNode('heading', { level: block.level }).run()
      else this.chain().setParagraph().run()
    },
  },
}
</script>

<style scoped>
/* Размеры и цвета — из макета N3 */
.toolbar {
  display: flex;
  align-items: center;
  gap: 2px;
}

.toolbar__block {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--r-ctrl);
  background: none;
  font: inherit;
  font-size: var(--text-xs);
  color: var(--fg-label);
  cursor: pointer;
}

.toolbar__block svg {
  width: 13px;
  height: 13px;
  color: var(--fg-icon);
}

.toolbar__sep {
  width: 1px;
  height: 20px;
  margin: 0 4px;
  background: var(--border);
}

.toolbar__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: var(--r-ctrl);
  background: none;
  color: var(--fg-label);
  cursor: pointer;
}

.toolbar__block:hover,
.toolbar__btn:hover {
  background: var(--bg-selected);
}

.toolbar__btn--on {
  background: var(--brand-soft);
  color: var(--brand-fill);
}

.toolbar__btn:disabled {
  opacity: .4;
  cursor: default;
}

.toolbar__btn svg {
  width: 17px;
  height: 17px;
}

.toolbar__tms {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 32px;
  padding: 0 11px;
  border: 0;
  border-radius: var(--r-md);
  background: var(--brand-soft);
  font: inherit;
  font-size: var(--text-xs);
  font-weight: 500;
  color: var(--brand-fill);
  cursor: pointer;
}

.toolbar__tms:hover {
  background: var(--brand-line);
}

.toolbar__tms svg {
  width: 16px;
  height: 16px;
}

.toolbar__tms svg:last-child {
  width: 13px;
  height: 13px;
}
</style>
