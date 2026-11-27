<template>
  <div class="slash" role="listbox" aria-label="Вставить">
    <div class="slash__query">/{{ query }}<span class="slash__caret"></span></div>
    <template v-for="group in groups" :key="group.id">
      <span class="slash__group">{{ group.title }}</span>
      <button
          v-for="item in group.items"
          :key="item.key"
          class="slash__item"
          :class="{ 'slash__item--active': item === items[active] }"
          type="button"
          role="option"
          :aria-selected="item === items[active]"
          @mousedown.prevent="command(item)"
          @mouseenter="active = items.indexOf(item)"
      >
        <component :is="item.icon" class="slash__icon"/>
        <span class="slash__text">
          <span class="slash__title">{{ item.title }}</span>
          <span v-if="item.hint" class="slash__hint">{{ item.hint }}</span>
        </span>
      </button>
    </template>
    <p v-if="!items.length" class="slash__empty">Ничего не нашли</p>
  </div>
</template>

<script>
const GROUPS = Object.freeze([
  { id: 'tms', title: 'Элементы TMS' },
  { id: 'blocks', title: 'Блоки' },
])

/**
 * Меню вставки по «/» (макет N3): что вставить — элемент TMS или блок. Стрелки выбирают, Enter вставляет;
 * клавиши ему передаёт расширение slashCommand через onKeyDown
 */
export default {
  name: 'SlashMenu',

  props: {
    items: { type: Array, required: true },
    query: { type: String, default: '' },
    /** От Suggestion: вставить выбранное вместо «/запроса» */
    command: { type: Function, required: true },
  },

  data() {
    return { active: 0 }
  },

  computed: {
    groups() {
      return GROUPS.map((group) => ({ ...group, items: this.items.filter((item) => item.group === group.id) })).filter((group) => group.items.length)
    },
  },

  watch: {
    items() {
      this.active = 0
    },
  },

  methods: {
    /** true — клавишу обработали, редактору её не отдавать */
    onKeyDown(event) {
      if (!this.items.length) return false
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const step = event.key === 'ArrowDown' ? 1 : -1
        this.active = (this.active + step + this.items.length) % this.items.length
        this.$nextTick(() => this.$el.querySelector('.slash__item--active')?.scrollIntoView({ block: 'nearest' }))
        return true
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        this.command(this.items[this.active])
        return true
      }
      return false
    },
  },
}
</script>

<style scoped>
/* Размеры и цвета — из макета N3 */
.slash {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 380px;
  max-height: 420px;
  padding: 8px;
  overflow-y: auto;
  border: 1px solid var(--border-field);
  border-radius: 10px;
  background: var(--bg);
  box-shadow: 0 12px 32px rgba(20, 20, 30, .14), 0 2px 6px rgba(20, 20, 30, .06);
  font-family: var(--font-ui);
}

.slash__query {
  box-sizing: border-box;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  height: 34px;
  margin-bottom: 4px;
  padding: 0 10px;
  border: 1px solid var(--border-field);
  border-radius: var(--r-md);
  font-size: var(--text-xs);
  color: var(--fg);
}

.slash__caret {
  display: inline-block;
  width: 1.5px;
  height: 16px;
  margin-left: 1px;
  background: var(--fg);
}

.slash__group {
  padding: 6px 8px 4px;
  font-size: 11px;
  letter-spacing: .06em;
  text-transform: uppercase;
  color: var(--fg-icon);
}

.slash__item {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border: 0;
  border-radius: var(--r-md);
  background: none;
  font: inherit;
  text-align: left;
  color: var(--fg);
  cursor: pointer;
}

.slash__item--active {
  background: var(--brand-soft);
}

.slash__icon {
  flex-shrink: 0;
  width: 17px;
  height: 17px;
  color: var(--fg-secondary);
}

.slash__item--active .slash__icon {
  color: var(--brand-fill);
}

.slash__text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.slash__title {
  font-size: var(--text-xs);
}

.slash__item--active .slash__title {
  font-weight: 500;
}

.slash__hint {
  font-size: 12px;
  color: var(--fg-muted);
}

.slash__empty {
  margin: 0;
  padding: 8px;
  font-size: var(--text-xs);
  color: var(--fg-muted);
}
</style>
