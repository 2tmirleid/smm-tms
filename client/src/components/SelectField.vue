<template>
  <div class="select" :class="{ 'select--sm': small, 'select--disabled': disabled }">
    <DropdownMenu @close="onClose">
      <template #trigger="{ toggle, open }">
        <button
            ref="button"
            class="select__button"
            :class="{ 'select__button--open': open }"
            type="button"
            :disabled="disabled"
            aria-haspopup="menu"
            :aria-expanded="open"
            :aria-label="ariaLabel"
            @click="toggleMenu(toggle, open)"
            @keydown.down.prevent="open || toggleMenu(toggle, open)"
        >
          <UserAvatar v-if="selected?.user" :user="selected.user" :size="small ? 18 : 20"/>
          <span class="select__value" :class="{ 'select__value--placeholder': !selected }">{{ selected?.label ?? placeholder }}</span>
          <ChevronDownIcon class="select__chevron"/>
        </button>
      </template>

      <button
          v-for="(option, index) in options"
          :key="String(option.value)"
          :ref="(el) => setOption(index, el)"
          class="dropdown__item select__option"
          :class="{ 'select__option--selected': option === selected }"
          type="button"
          role="menuitemradio"
          :aria-checked="option === selected"
          :disabled="option.disabled"
          @click="choose(option)"
          @keydown="moveFocus($event, index)"
      >
        <UserAvatar v-if="option.user" :user="option.user" :size="20"/>
        <span class="select__label">{{ option.label }}</span>
        <span v-if="option.hint" class="select__hint">{{ option.hint }}</span>
        <CheckSmallIcon class="select__check" :style="{ visibility: option === selected ? 'visible' : 'hidden' }"/>
      </button>
      <p v-if="!options.length" class="select__empty">{{ emptyText }}</p>
    </DropdownMenu>
  </div>
</template>

<script>
import DropdownMenu from "@/components/DropdownMenu.vue";
import UserAvatar from "@/components/UserAvatar.vue";
import ChevronDownIcon from "@/components/Icons/ChevronDownIcon.vue";
import CheckSmallIcon from "@/components/Icons/CheckSmallIcon.vue";

/**
 * Выпадающий список в стиле TMS вместо нативного select. options: [{ value, label, hint?, user?, disabled? }];
 * hint — приглушённое пояснение справа, user — аватар. Ширина — во всю ширину родителя.
 * Клавиатура: ↓ открывает, ↑/↓/Home/End ходят по вариантам, Enter выбирает, Esc закрывает.
 */
export default {
  name: 'SelectField',
  components: {DropdownMenu, UserAvatar, ChevronDownIcon, CheckSmallIcon},
  emits: ['update:modelValue'],

  props: {
    modelValue: { type: [String, Number, Boolean], default: null },
    options: { type: Array, required: true },
    placeholder: { type: String, default: 'Выберите' },
    emptyText: { type: String, default: 'Выбрать не из чего' },
    ariaLabel: { type: String, default: null },
    disabled: { type: Boolean, default: false },
    /** 30px — для панели свойств сценария; по умолчанию 36px, как field-compact */
    small: { type: Boolean, default: false },
  },

  created() {
    // Кнопки вариантов по индексу — для перехода стрелками. Нереактивно: шаблону не нужно
    this.optionButtons = []
  },

  computed: {
    selected() {
      return this.options.find((option) => option.value === this.modelValue) ?? null
    },
  },

  methods: {
    setOption(index, el) {
      this.optionButtons[index] = el
    },

    // Открыли — фокус на выбранном варианте (или первом), чтобы сразу ходить стрелками
    async toggleMenu(toggle, open) {
      toggle()
      if (open) return
      await this.$nextTick()
      const index = Math.max(0, this.options.indexOf(this.selected))
      this.optionButtons[index]?.focus()
    },

    choose(option) {
      if (option.value !== this.modelValue) this.$emit('update:modelValue', option.value)
      this.$refs.button.focus()
    },

    // Esc и клик мимо — фокус возвращается на поле, если был внутри списка
    onClose() {
      if (this.optionButtons.includes(document.activeElement)) this.$refs.button?.focus()
    },

    moveFocus(event, index) {
      const last = this.options.length - 1
      const target = { ArrowDown: Math.min(index + 1, last), ArrowUp: Math.max(index - 1, 0), Home: 0, End: last }[event.key]
      if (target === undefined) return
      event.preventDefault()
      this.optionButtons[target]?.focus()
    },
  },
}
</script>

<style scoped>
.select {
  display: flex;
  min-width: 0;
}

/* Триггер меню — во всю ширину поля */
.select :deep(.dropdown) {
  display: flex;
  flex: 1;
  min-width: 0;
}

/* Как .field.field-compact */
.select__button {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
  height: var(--h-field);
  padding: 0 10px 0 12px;
  border: 1px solid var(--border-field);
  border-radius: var(--r-md);
  background: var(--bg);
  font: inherit;
  font-size: var(--text-ui);
  color: var(--fg);
  text-align: left;
  cursor: pointer;
}

.select__button:hover:not(:disabled) {
  border-color: var(--border-dashed);
}

.select__button:focus-visible,
.select__button--open {
  border-color: var(--fg);
  outline: none;
  box-shadow: inset 0 0 0 .5px var(--fg);
}

.select__button:disabled {
  background: var(--bg-muted);
  color: var(--fg-muted);
  cursor: default;
}

.select__value {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.select__value--placeholder {
  color: var(--fg-muted);
}

.select__chevron {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  color: var(--fg-icon);
  transition: transform .15s;
}

.select__button--open .select__chevron {
  transform: rotate(180deg);
}

/* Компактный — панель свойств сценария */
.select--sm .select__button {
  height: 30px;
  padding: 0 6px 0 8px;
  border-radius: var(--r-ctrl);
  font-size: 13.5px;
}

.select--sm .select__chevron {
  width: 14px;
  height: 14px;
}

.select__option--selected {
  font-weight: 500;
  color: var(--fg);
}

.select__option:focus-visible {
  outline: none;
  background: var(--bg-selected);
}

.select__label {
  overflow: hidden;
  text-overflow: ellipsis;
}

.select__hint {
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 400;
  color: var(--fg-muted);
}

.select__check {
  margin-left: auto;
  padding-left: 8px;
}

.select__empty {
  margin: 0;
  padding: 8px 10px;
  font-size: var(--text-sm);
  color: var(--fg-muted);
}
</style>
