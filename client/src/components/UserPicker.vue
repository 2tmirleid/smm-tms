<template>
  <div class="picker" @focusout="onFocusOut">
    <SearchIcon class="picker__icon"/>
    <input
        v-model="query"
        class="field field-compact picker__input"
        :placeholder="placeholder"
        autocomplete="off"
        @focus="open"
        @input="onInput"
    >

    <ul v-if="isOpen" class="picker__list" role="listbox">
      <li v-if="!results.length" class="picker__empty">{{ isLoading ? 'Ищем…' : 'Никого не нашли' }}</li>
      <li
          v-for="person in results"
          :key="person.id"
          class="picker__option"
          role="option"
          @mousedown.prevent="choose(person)"
      >
        <UserAvatar :user="person" :size="26"/>
        <span class="picker__text">
          <span class="picker__name">{{ fullName(person) }}</span>
          <span class="picker__email">{{ person.email }}</span>
        </span>
      </li>
    </ul>
  </div>
</template>

<script>
import {fullName} from "@/utils/user";
import UserAvatar from "@/components/UserAvatar.vue";
import SearchIcon from "@/components/Icons/SearchIcon.vue";

const DEBOUNCE_MS = 250

export default {
  name: 'UserPicker',
  components: {UserAvatar, SearchIcon},
  emits: ['update:modelValue'],

  props: {
    modelValue: { type: Object, default: null },
    /** (term) => Promise<User[]> — поиск на сервере */
    search: { type: Function, required: true },
    placeholder: { type: String, default: 'Найти по имени, почте или нику' },
  },

  data() {
    return { query: '', results: [], isOpen: false, isLoading: false, timer: null }
  },

  watch: {
    // Родитель сбросил выбор (например, после добавления) — очищаем поле
    modelValue(value) {
      if (!value) this.query = ''
    },
  },

  beforeUnmount() {
    clearTimeout(this.timer)
  },

  methods: {
    fullName,

    open() {
      this.isOpen = true
      this.load()
    },

    onInput() {
      if (this.modelValue) this.$emit('update:modelValue', null)
      this.isOpen = true
      clearTimeout(this.timer)
      this.timer = setTimeout(() => this.load(), DEBOUNCE_MS)
    },

    async load() {
      this.isLoading = true
      try {
        this.results = await this.search(this.query.trim())
      } catch {
        this.results = []
      } finally {
        this.isLoading = false
      }
    },

    choose(person) {
      this.query = fullName(person)
      this.isOpen = false
      this.$emit('update:modelValue', person)
    },

    onFocusOut(event) {
      if (!this.$el.contains(event.relatedTarget)) this.isOpen = false
    },
  },
}
</script>

<style scoped>
.picker {
  position: relative;
}

.picker__icon {
  position: absolute;
  top: 50%;
  left: 12px;
  width: 15px;
  height: 15px;
  color: var(--fg-icon);
  transform: translateY(-50%);
  pointer-events: none;
}

.picker__input,
.picker__input:focus {
  padding-left: 36px;
}

.picker__list {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 20;
  max-height: 264px;
  overflow-y: auto;
  margin: 0;
  padding: 4px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--bg);
  box-shadow: 0 8px 24px rgba(26, 26, 28, .12);
  list-style: none;
}

.picker__option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border-radius: var(--r-ctrl);
  cursor: pointer;
}

.picker__option:hover {
  background: var(--bg-selected);
}

.picker__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.picker__name {
  font-size: var(--text-ui);
  color: var(--fg);
}

.picker__email {
  font-size: var(--text-label);
  color: var(--fg-muted);
}

.picker__empty {
  padding: 8px;
  font-size: var(--text-sm);
  color: var(--fg-muted);
}
</style>
