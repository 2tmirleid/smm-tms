<template>
  <div class="mention-input">
    <textarea
        ref="input"
        v-bind="$attrs"
        :value="modelValue"
        @input="onInput"
        @keydown="onKeydown"
        @click="detect"
        @blur="close"
    ></textarea>
    <ul v-if="options.length" class="mention-input__list" role="listbox" aria-label="Упомянуть участника">
      <li
          v-for="(member, index) in options"
          :key="member.user.id"
          class="mention-input__option"
          :class="{ 'mention-input__option--active': index === active }"
          role="option"
          :aria-selected="index === active"
          @mousedown.prevent="pick(member)"
          @mouseenter="active = index"
      >
        <UserAvatar :user="member.user" :size="22"/>
        <span class="mention-input__name">{{ fullName(member.user) }}</span>
        <span class="mention-input__nick">@{{ member.user.username }}</span>
      </li>
    </ul>
  </div>
</template>

<script>
import {fullName} from "@/utils/user";
import UserAvatar from "@/components/UserAvatar.vue";

const SHOWN = 6
// «@мар» перед курсором: начало строки или не буква перед @
const QUERY = /(?:^|[^\p{L}\p{N}_@])@([\p{L}\p{N}_]{0,32})$/u

/**
 * Поле комментария с упоминаниями: «@» и начало ника или имени — подсказка участников проекта, Enter или Tab —
 * вставить «@ник». Упомянутый получит уведомление. Атрибуты и обработчики родителя — на textarea
 */
export default {
  name: 'MentionTextarea',
  components: {UserAvatar},
  inheritAttrs: false,
  emits: ['update:modelValue'],

  props: {
    modelValue: { type: String, default: '' },
    /** Участники проекта [{ user, role }]; упомянуть можно тех, у кого есть ник */
    members: { type: Array, default: () => [] },
  },

  data() {
    return { query: null, active: 0 }
  },

  computed: {
    options() {
      if (this.query === null) return []
      const query = this.query.toLowerCase()
      return this.members
          .filter((member) => member.user.username && member.user.active !== false)
          .filter((member) => [member.user.username, member.user.name, member.user.surname].some((value) => value?.toLowerCase().startsWith(query)))
          .slice(0, SHOWN)
    },
  },

  methods: {
    fullName,

    focus() {
      this.$refs.input.focus()
    },

    onInput(event) {
      this.$emit('update:modelValue', event.target.value)
      this.detect()
    },

    detect() {
      const input = this.$refs.input
      const before = input.value.slice(0, input.selectionStart)
      const match = QUERY.exec(before)
      this.query = match ? match[1] : null
      this.active = 0
    },

    close() {
      this.query = null
    },

    onKeydown(event) {
      if (!this.options.length) return
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        const step = event.key === 'ArrowDown' ? 1 : -1
        this.active = (this.active + step + this.options.length) % this.options.length
      } else if ((event.key === 'Enter' && !event.ctrlKey && !event.metaKey) || event.key === 'Tab') {
        event.preventDefault()
        event.stopImmediatePropagation()
        this.pick(this.options[this.active])
      } else if (event.key === 'Escape') {
        event.stopPropagation()
        this.close()
      }
    },

    pick(member) {
      const input = this.$refs.input
      const caret = input.selectionStart
      const before = input.value.slice(0, caret).replace(/@[\p{L}\p{N}_]*$/u, `@${member.user.username} `)
      const value = before + input.value.slice(caret)
      this.$emit('update:modelValue', value)
      this.close()
      this.$nextTick(() => {
        input.focus()
        input.setSelectionRange(before.length, before.length)
      })
    },
  },
}
</script>

<style scoped>
.mention-input {
  position: relative;
}

.mention-input textarea {
  box-sizing: border-box;
  width: 100%;
}

.mention-input__list {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 30;
  min-width: 280px;
  margin: 0;
  padding: 4px;
  list-style: none;
  border: 1px solid var(--border-field);
  border-radius: var(--r-md);
  background: var(--bg);
  box-shadow: 0 8px 24px rgba(20, 20, 30, .12);
}

.mention-input__option {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  padding: 0 8px;
  border-radius: var(--r-ctrl);
  font-size: var(--text-sm);
  cursor: pointer;
}

.mention-input__option--active {
  background: var(--bg-selected);
}

.mention-input__name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--fg);
}

.mention-input__nick {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--fg-muted);
}
</style>
