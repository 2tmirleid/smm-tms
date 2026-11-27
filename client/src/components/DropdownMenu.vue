<template>
  <div ref="trigger" class="dropdown" v-bind="$attrs">
    <slot name="trigger" :toggle="toggle" :open="isOpen"/>
  </div>

  <!-- В body: меню не обрезается прокруткой дерева и панелей -->
  <Teleport to="body">
    <div
        v-if="isOpen"
        ref="menu"
        class="dropdown__menu"
        role="menu"
        :style="position"
        @click="onMenuClick"
    >
      <slot :close="close"/>
    </div>
  </Teleport>
</template>

<script>
const GAP = 4

/**
 * Меню у кнопки-триггера. Пункты — элементы с классом dropdown__item (кнопки или ссылки);
 * клик по пункту закрывает меню, если autoClose. Закрывается кликом мимо, Esc, прокруткой.
 */
export default {
  name: 'DropdownMenu',
  // Корней два (триггер и меню в body): классы и атрибуты от родителя — на триггер
  inheritAttrs: false,
  emits: ['close'],

  props: {
    align: { type: String, default: 'left', validator: (value) => ['left', 'right'].includes(value) },
    autoClose: { type: Boolean, default: true },
    width: { type: Number, default: null },
  },

  data() {
    return { isOpen: false, position: {} }
  },

  beforeUnmount() {
    this.unlisten()
  },

  methods: {
    toggle() {
      if (this.isOpen) this.close()
      else this.open()
    },

    async open() {
      this.isOpen = true
      this.place()
      document.addEventListener('mousedown', this.onOutside, true)
      // На погружении: Esc закрывает меню раньше, чем его услышит модальное окно вокруг
      document.addEventListener('keydown', this.onKeydown, true)
      window.addEventListener('scroll', this.onScroll, true)
      window.addEventListener('resize', this.close)
      await this.$nextTick()
      this.place()
    },

    close() {
      if (!this.isOpen) return
      this.isOpen = false
      this.unlisten()
      this.$emit('close')
    },

    unlisten() {
      document.removeEventListener('mousedown', this.onOutside, true)
      document.removeEventListener('keydown', this.onKeydown, true)
      window.removeEventListener('scroll', this.onScroll, true)
      window.removeEventListener('resize', this.close)
    },

    // Под триггером, а если снизу не хватает места — над ним
    place() {
      const rect = this.$refs.trigger.getBoundingClientRect()
      const menuHeight = this.$refs.menu?.offsetHeight ?? 0
      const fitsBelow = rect.bottom + GAP + menuHeight <= window.innerHeight
      this.position = {
        top: `${fitsBelow ? rect.bottom + GAP : Math.max(GAP, rect.top - GAP - menuHeight)}px`,
        ...(this.align === 'right'
            ? { right: `${window.innerWidth - rect.right}px` }
            : { left: `${rect.left}px` }),
        ...(this.width ? { width: `${this.width}px` } : { minWidth: `${Math.max(rect.width, 180)}px` }),
      }
    },

    onOutside(event) {
      if (!this.$refs.trigger.contains(event.target) && !this.$refs.menu?.contains(event.target)) this.close()
    },

    onKeydown(event) {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      this.close()
    },

    // Меню закреплено относительно окна: при прокрутке страницы оно бы «отъехало» от кнопки
    onScroll(event) {
      if (!this.$refs.menu?.contains(event.target)) this.close()
    },

    onMenuClick(event) {
      if (this.autoClose && event.target.closest('.dropdown__item')) this.close()
    },
  },
}
</script>

<style scoped>
.dropdown {
  display: inline-flex;
}

/* Над модальными окнами (90) — в них тоже бывают списки, но под уведомлениями (100) */
.dropdown__menu {
  position: fixed;
  z-index: 95;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  max-height: min(420px, calc(100vh - 16px));
  overflow-y: auto;
  padding: 4px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--bg);
  box-shadow: 0 10px 28px rgba(26, 26, 28, .14);
}

.dropdown__menu :slotted(.dropdown__item) {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 32px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--r-ctrl);
  background: none;
  color: var(--fg-strong-2);
  font: inherit;
  font-size: var(--text-sm);
  text-align: left;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
}

.dropdown__menu :slotted(.dropdown__item:hover) {
  background: var(--bg-selected);
  color: var(--fg);
}

.dropdown__menu :slotted(.dropdown__item:disabled) {
  opacity: .5;
  cursor: default;
  background: none;
}

.dropdown__menu :slotted(.dropdown__item svg) {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  color: var(--fg-icon);
}

/* Пункт в две строки: название и подсказка под ним (dropdown__hint) */
.dropdown__menu :slotted(.dropdown__item--rich) {
  padding-top: 8px;
  padding-bottom: 8px;
  line-height: 1.35;
  white-space: normal;
}

.dropdown__menu :slotted(.dropdown__item--rich svg) {
  width: 17px;
  height: 17px;
}

.dropdown__menu :slotted(.dropdown__hint) {
  display: block;
  font-size: 12px;
  color: var(--fg-muted);
}

.dropdown__menu :slotted(.dropdown__item--danger) {
  color: var(--st-failed);
}

.dropdown__menu :slotted(.dropdown__item--danger svg) {
  color: var(--st-failed);
}

.dropdown__menu :slotted(.dropdown__divider) {
  height: 1px;
  margin: 4px 0;
  background: var(--border-soft);
}

.dropdown__menu :slotted(.dropdown__label) {
  padding: 8px 10px 4px;
  font-size: var(--text-label);
  letter-spacing: .05em;
  text-transform: uppercase;
  color: var(--fg-muted);
}
</style>
