<template>
  <!-- Ширину задаёт страница: класс на компоненте попадает на корневой label -->
  <label class="search" :class="{ 'search--sm': small, 'search--key': hotkey }">
    <SearchIcon/>
    <input
        ref="input"
        class="search__input"
        type="search"
        :value="modelValue"
        :placeholder="placeholder"
        @input="$emit('update:modelValue', $event.target.value)"
    >
    <kbd v-if="hotkey" class="search__key">{{ hotkey }}</kbd>
  </label>
</template>

<script>
import SearchIcon from "@/components/Icons/SearchIcon.vue";

/** Поле поиска в панелях списков (макеты K1, K2, L1, L2); small — 32px вместо 34px */
export default {
  name: 'SearchInput',
  components: {SearchIcon},
  emits: ['update:modelValue'],

  props: {
    modelValue: { type: String, default: '' },
    placeholder: { type: String, default: 'Поиск' },
    small: { type: Boolean, default: false },
    /** Поставить курсор при появлении — в выпадающих меню */
    autofocus: { type: Boolean, default: false },
    /** Подсказка справа, какой клавишей сюда попасть («/» в дереве вики); саму клавишу ловит страница */
    hotkey: { type: String, default: null },
  },

  mounted() {
    if (this.autofocus) this.focus()
  },

  methods: {
    focus() {
      this.$refs.input.focus()
    },
  },
}
</script>

<style scoped>
.search {
  position: relative;
  display: block;
}

.search svg {
  position: absolute;
  top: 50%;
  left: 10px;
  width: 16px;
  height: 16px;
  color: var(--fg-icon);
  transform: translateY(-50%);
  pointer-events: none;
}

.search__input {
  box-sizing: border-box;
  width: 100%;
  height: 34px;
  padding: 0 10px 0 35px;
  border: 1px solid var(--border-field);
  border-radius: var(--r-md);
  font: inherit;
  font-size: 13.5px;
  outline: none;
}

.search__input:focus {
  border-color: var(--brand-fill);
}

.search--key .search__input {
  padding-right: 34px;
}

/* Как в макете N1: моноширинная клавиша в рамке у правого края */
.search__key {
  position: absolute;
  top: 50%;
  right: 9px;
  padding: 0 5px;
  border: 1px solid var(--border-soft);
  border-radius: 4px;
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 16px;
  color: var(--fg-icon);
  transform: translateY(-50%);
  pointer-events: none;
}

.search--sm svg {
  width: 15px;
  height: 15px;
}

.search--sm .search__input {
  height: 32px;
  padding-left: 33px;
  font-size: 13px;
}
</style>
