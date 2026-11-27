<template>
  <div ref="root" class="bell">
    <button
        class="bell__button"
        :class="{ 'bell__button--open': isOpen }"
        type="button"
        :title="summary.unread ? `Уведомления: непрочитанных ${summary.unread}` : 'Уведомления'"
        aria-label="Уведомления"
        :aria-expanded="isOpen"
        @click="toggle"
    >
      <BellIcon/>
      <span v-if="summary.hasNew && !isOpen" class="bell__new" aria-hidden="true"></span>
    </button>

    <div v-if="isOpen" class="panel" role="dialog" aria-label="Уведомления">
      <div class="panel__head">
        <span class="panel__title">Уведомления</span>
        <button v-if="summary.unread" class="panel__read-all" type="button" @click="$refs.feed.readAll()"><CheckIcon/>Прочитать все</button>
      </div>
      <NotificationFeed ref="feed" class="panel__feed" @open="close"/>
      <div class="panel__foot">
        <RouterLink class="panel__all" :to="{ name: 'notifications' }" @click="close">Все уведомления<ArrowRightIcon/></RouterLink>
      </div>
    </div>
  </div>
</template>

<script>
import {mapActions, mapState} from "pinia";
import {useNotificationsStore} from "@/stores/notifications";
import NotificationFeed from "@/components/inbox/NotificationFeed.vue";
import ArrowRightIcon from "@/components/Icons/ArrowRightIcon.vue";
import BellIcon from "@/components/Icons/BellIcon.vue";
import CheckIcon from "@/components/Icons/CheckIcon.vue";

/**
 * Колокольчик в шапке (макет P1). Красная точка — есть новые с прошлого открытия; открыли список — гаснет,
 * сами уведомления остаются непрочитанными. Esc или клик мимо — закрыть
 */
export default {
  name: 'NotificationBell',
  components: {NotificationFeed, ArrowRightIcon, BellIcon, CheckIcon},

  data() {
    return { isOpen: false }
  },

  computed: {
    ...mapState(useNotificationsStore, ['summary']),
  },

  beforeUnmount() {
    this.unlisten()
  },

  methods: {
    ...mapActions(useNotificationsStore, ['seen', 'refresh']),

    toggle() {
      if (this.isOpen) this.close()
      else this.openPanel()
    },

    openPanel() {
      this.isOpen = true
      this.refresh()
      this.seen()
      document.addEventListener('mousedown', this.onOutside)
      document.addEventListener('keydown', this.onKey)
    },

    close() {
      this.isOpen = false
      this.unlisten()
    },

    unlisten() {
      document.removeEventListener('mousedown', this.onOutside)
      document.removeEventListener('keydown', this.onKey)
    },

    // Меню «⋯» уведомления живёт в body — клик по нему тоже не «мимо»
    onOutside(event) {
      if (this.$refs.root.contains(event.target) || event.target.closest('.dropdown__menu')) return
      this.close()
    },

    onKey(event) {
      if (event.key === 'Escape' && !document.querySelector('.dropdown__menu')) this.close()
    },
  },
}
</script>

<style scoped>
.bell {
  position: relative;
}

.bell__button {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--fg-secondary);
  cursor: pointer;
}

.bell__button:hover {
  background: var(--bg-selected);
  color: var(--fg);
}

.bell__button--open,
.bell__button--open:hover {
  background: var(--brand-soft);
  box-shadow: inset 0 0 0 1px var(--notice-quote-line);
  color: var(--brand-fill);
}

.bell__button svg {
  width: 19px;
  height: 19px;
}

.bell__new {
  position: absolute;
  top: 6px;
  right: 7px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--notice-new);
  box-shadow: 0 0 0 2px var(--bg);
}

/* Список — под колокольчиком, правым краем к нему */
.panel {
  position: absolute;
  top: calc(100% + 8px);
  right: -6px;
  z-index: 60;
  display: flex;
  flex-direction: column;
  width: 440px;
  max-height: min(720px, calc(100dvh - var(--h-topbar) - 24px));
  overflow: hidden;
  border: 1px solid var(--border-field);
  border-radius: 12px;
  background: var(--bg);
  box-shadow: 0 18px 48px rgba(20, 20, 30, .16), 0 3px 8px rgba(20, 20, 30, .06);
}

.panel__head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 30px;
  padding: 16px 16px 12px;
}

.panel__title {
  flex: 1;
  font-size: 16px;
  font-weight: 600;
}

.panel__read-all {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 13px;
  color: var(--brand-fill);
  cursor: pointer;
}

.panel__read-all:hover {
  color: var(--brand);
}

.panel__read-all svg {
  width: 14px;
  height: 14px;
  stroke-width: 2.2;
}

.panel__feed {
  flex: 1;
}

.panel__foot {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: flex-end;
  height: 46px;
  padding: 0 16px;
  border-top: 1px solid var(--border-faint);
  background: var(--bg-muted);
}

.panel__all {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  font-weight: 500;
  color: var(--brand-fill);
  text-decoration: none;
}

.panel__all:hover {
  color: var(--brand);
}

.panel__all svg {
  width: 14px;
  height: 14px;
  stroke-width: 2;
}
</style>
