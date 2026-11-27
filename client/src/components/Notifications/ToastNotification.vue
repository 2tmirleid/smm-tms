<template>
  <div
      class="toast"
      :class="[`toast--${type}`, { 'toast--persistent': !isAutoclose }]"
      :style="{ '--toast-life': life }"
      :role="type === 'error' ? 'alert' : 'status'"
  >
    <div class="toast__row">
      <svg class="toast__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
           stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <SuccessNotificationIcon v-if="type === 'success'"/>

        <WarningNotificationIcon v-else-if="type === 'warning'"/>

        <ErrorNotificationIcon  v-else/>
      </svg>

      <div class="toast__body">
        <span class="toast__title">{{ title }}</span>
        <span v-if="description" class="toast__text">{{ description }}</span>

        <ul v-if="args.length" class="toast__args">
          <li v-for="(arg, i) in args" :key="i">{{ arg }}</li>
        </ul>
      </div>

      <button class="toast__close" type="button" aria-label="Закрыть уведомление" @click="$emit('close')">
        <CloseNotificationIcon/>
      </button>
    </div>

    <div v-if="isAutoclose" class="toast__timer">
      <span @animationend="$emit('close')"></span>
    </div>
  </div>
</template>

<script>
import SuccessNotificationIcon from "@/components/Icons/Notification/Toast/SuccessNotificationIcon.vue";
import WarningNotificationIcon from "@/components/Icons/Notification/Toast/WarningNotificationIcon.vue";
import ErrorNotificationIcon from "@/components/Icons/Notification/Toast/ErrorNotificationIcon.vue";
import CloseNotificationIcon from "@/components/Icons/Notification/Toast/CloseNotificationIcon.vue";

export default {
  name: 'ToastNotification',
  components: {SuccessNotificationIcon, WarningNotificationIcon, ErrorNotificationIcon, CloseNotificationIcon},
  emits: ['close'],

  props: {
    type: {
      type: String,
      default: 'success',
      validator: (v) => ['success', 'warning', 'error'].includes(v),
    },
    title:       { type: String, required: true },
    description: { type: String, default: '' },
    args:        { type: Array,  default: () => [] },

    /* висит до клика по крестику; для ошибок включается само */
    persistent:  { type: Boolean, default: false },
  },

  computed: {
    isAutoclose() {
      return !this.persistent && this.type !== 'error'
    },
    life() {
      return this.type === 'warning' ? '6s' : '4s'
    },
  },

  mounted() {
    /* если у человека включено «уменьшить движение», CSS-анимация
       отключена, animationend не сработает — закрываем по таймеру */
    if (!this.isAutoclose) return
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    this.timer = setTimeout(() => this.$emit('close'), parseFloat(this.life) * 1000)
  },

  beforeUnmount() {
    clearTimeout(this.timer)
  },
}
</script>

<style scoped>
/* ============ КАРТОЧКА ============ */
.toast {
  width: min(400px, calc(100vw - 48px));
  box-sizing: border-box;
  display: flex;
  flex-direction: column;          /* строка с текстом + полоса таймера */
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  box-shadow: 0 6px 20px rgba(16, 16, 20, 0.08);
  overflow: hidden;                /* чтобы полоса таймера не вылезала за радиус */
}

.toast__row {
  display: flex;
  gap: 12px;
  padding: 14px 16px;
}

/* ============ ИКОНКА ТИПА ============ */
.toast__icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  margin-top: 1px;                 /* оптическое выравнивание с заголовком */
}

/* единственное, что задаёт тип — цвет иконки и полосы */
.toast--success .toast__icon { color: var(--st-passed); }
.toast--warning .toast__icon { color: var(--st-blocked); }
.toast--error   .toast__icon { color: var(--st-failed); }

/* ============ ТЕКСТ ============ */
.toast__body {
  flex-grow: 1;
  min-width: 0;                    /* иначе длинное слово растянет карточку */
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.toast__title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--fg);
}

.toast__text {
  font-size: 14px;
  line-height: 1.5;
  color: var(--fg-secondary);
}

/* ============ ARGS ============ */
.toast__args {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.toast__args li {
  position: relative;
  padding-left: 14px;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--fg-label);
}

.toast__args li::before {
  content: '';
  position: absolute;
  left: 3px;
  top: 9px;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--fg-muted);
}

/* ============ КНОПКА ЗАКРЫТИЯ ============ */
.toast__close {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: var(--r-chip);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--fg-muted);
  cursor: pointer;
  transition: background-color .12s ease, color .12s ease;
}

.toast__close:hover {
  background: var(--bg-selected);
  color: var(--fg);
}

.toast__close:focus-visible {
  outline: 2px solid var(--fg);
  outline-offset: 2px;
}

/* иконка внутри кнопки: её <svg> — корень дочернего компонента,
   поэтому scoped-селектор до него достаёт */
.toast__close svg {
  width: 14px;
  height: 14px;
}

/* ============ ПОЛОСА АВТОЗАКРЫТИЯ ============ */
.toast__timer {
  height: 2px;
  background: var(--st-track);
}

.toast__timer span {
  display: block;
  height: 100%;
  animation: toast-timer var(--toast-life, 4s) linear forwards;
}

.toast--success .toast__timer span { background: var(--st-passed); }
.toast--warning .toast__timer span { background: var(--st-blocked); }
.toast--error   .toast__timer span { background: var(--st-failed); }

/* наведение ставит отсчёт на паузу — человек успевает дочитать */
.toast:hover .toast__timer span { animation-play-state: paused; }

@keyframes toast-timer {
  from { width: 100%; }
  to   { width: 0; }
}

/* уважаем системную настройку «меньше движения» */
@media (prefers-reduced-motion: reduce) {
  .toast__timer span { animation: none; width: 100%; }
}
</style>