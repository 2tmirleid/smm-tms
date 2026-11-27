<template>
  <div class="notice" :class="{ 'notice--unread': !notice.read, 'notice--menu': isMenuOpen }" role="link" tabindex="0" @click="open" @keydown.enter="open">
    <span v-if="notice.actor" class="notice__who">
      <UserAvatar :user="notice.actor" :size="34"/>
      <span class="notice__badge" :class="`notice__badge--${view.tone}`"><component :is="view.icon"/></span>
    </span>
    <span v-else class="notice__type" :class="`notice__type--${view.tone}`"><component :is="view.icon"/></span>

    <span class="notice__body">
      <span class="notice__text">
        <template v-for="(part, index) in view.parts" :key="index">
          <b v-if="part.kind === 'bold'" class="notice__bold">{{ part.value }}</b>
          <span v-else-if="part.kind === 'code'" class="notice__code">{{ part.value }}</span>
          <template v-else>{{ part.value }}</template>
        </template>
      </span>
      <span v-if="view.quote" class="notice__quote">{{ view.quote }}</span>
      <span class="notice__meta">
        <template v-if="showProject">{{ notice.project.name }} · </template>{{ view.meta.join(' · ') }} · {{ when }}<template v-if="view.extra"> · {{ view.extra }}</template>
      </span>
    </span>

    <span class="notice__side">
      <span v-if="!notice.read" class="notice__dot" aria-label="Не прочитано"></span>
      <span class="notice__actions" @click.stop>
        <button v-if="!notice.read" class="notice__action" type="button" title="Отметить прочитанным" aria-label="Отметить прочитанным" @click="$emit('read', notice)">
          <CheckIcon/>
        </button>
        <DropdownMenu v-if="notice.watchable" align="right" @close="isMenuOpen = false">
          <template #trigger="{ toggle }">
            <button class="notice__action" type="button" aria-label="Ещё" @click="isMenuOpen = true; toggle()"><MoreIcon/></button>
          </template>
          <button class="dropdown__item" type="button" @click="$emit('unwatch', notice)"><EyeOffIcon/>{{ UNWATCH_LABELS[notice.subjectKind] }}</button>
        </DropdownMenu>
      </span>
    </span>
  </div>
</template>

<script>
import {describeNotification, UNWATCH_LABELS} from "@/utils/notifications";
import {relativeDay, timeAgo} from "@/utils/date";
import DropdownMenu from "@/components/DropdownMenu.vue";
import UserAvatar from "@/components/UserAvatar.vue";
import CheckIcon from "@/components/Icons/CheckIcon.vue";
import EyeOffIcon from "@/components/Icons/EyeOffIcon.vue";
import MoreIcon from "@/components/Icons/MoreIcon.vue";

const HOUR_MS = 3_600_000

/**
 * Уведомление в списке (макет P1): аватар автора со значком типа или значок события, текст, цитата, подпись
 * «Дефекты · 10 мин назад». Непрочитанное — с фоном и синей точкой; по наведению — «прочитано» и «⋯»
 */
export default {
  name: 'NotificationItem',
  components: {DropdownMenu, UserAvatar, CheckIcon, EyeOffIcon, MoreIcon},
  emits: ['open', 'read', 'unwatch'],

  props: {
    notice: { type: Object, required: true },
    /** На странице «Все уведомления» — с названием проекта */
    showProject: { type: Boolean, default: false },
  },

  data() {
    return { isMenuOpen: false, UNWATCH_LABELS }
  },

  computed: {
    view() {
      return describeNotification(this.notice)
    },

    // «10 мин назад» в пределах суток, дальше — «вчера, 17:20»
    when() {
      return Date.now() - new Date(this.notice.createdAt) < 6 * HOUR_MS ? timeAgo(this.notice.createdAt) : relativeDay(this.notice.createdAt)
    },
  },

  methods: {
    open() {
      this.$emit('open', this.notice, this.view.route)
    },
  },
}
</script>

<style scoped>
.notice {
  position: relative;
  display: flex;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-faint);
  cursor: pointer;
  outline: none;
}

.notice--unread {
  background: var(--notice-unread-bg);
}

.notice:hover,
.notice:focus-visible,
.notice--menu {
  background: var(--bg-selected);
}

.notice__who {
  position: relative;
  flex-shrink: 0;
  align-self: flex-start;
  height: 34px;
}

.notice__badge {
  position: absolute;
  right: -3px;
  bottom: -3px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--bg);
}

.notice__badge svg {
  width: 11px;
  height: 11px;
  stroke-width: 2.2;
}

.notice__type {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
}

.notice__type svg {
  width: 17px;
  height: 17px;
}

.notice__badge--red, .notice__type--red { color: var(--run-failed-fg); }
.notice__badge--brand, .notice__type--brand { color: var(--brand-fill); }
.notice__badge--ochre, .notice__type--ochre { color: var(--run-blocked-fg); }
.notice__badge--neutral, .notice__type--neutral { color: var(--fg-label); }

.notice__type--red { background: var(--run-failed-chip); }
.notice__type--brand { background: var(--brand-soft); }
.notice__type--ochre { background: var(--run-blocked-chip); }
.notice__type--neutral { background: var(--bg-selected); }

.notice__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.notice__text {
  font-size: var(--text-xs);
  line-height: 1.45;
  overflow-wrap: anywhere;
  color: var(--fg-strong-2);
}

.notice__bold {
  font-weight: 600;
  color: var(--fg);
}

.notice__code {
  font-family: var(--font-mono);
  font-size: 12.5px;
  color: var(--brand-fill);
}

.notice__quote {
  display: -webkit-box;
  padding: 6px 10px;
  overflow: hidden;
  border-left: 2px solid var(--notice-quote-line);
  border-radius: 0 4px 4px 0;
  background: var(--bg);
  font-size: 13px;
  line-height: 1.5;
  white-space: pre-line;
  color: var(--fg-secondary);
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.notice__meta {
  font-size: 12px;
  color: var(--fg-icon);
}

.notice__side {
  display: flex;
  flex-shrink: 0;
  justify-content: flex-end;
  min-width: 8px;
}

.notice__dot {
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--brand-fill);
}

/* По наведению вместо точки — «прочитано» и «⋯» (макет P1) */
.notice__actions {
  display: none;
  gap: 2px;
  align-self: flex-start;
}

.notice:hover .notice__actions,
.notice:focus-within .notice__actions,
.notice--menu .notice__actions {
  display: flex;
}

.notice:hover .notice__dot,
.notice:focus-within .notice__dot,
.notice--menu .notice__dot {
  display: none;
}

.notice__action {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: var(--bg);
  box-shadow: inset 0 0 0 1px var(--border-field);
  color: var(--fg-label);
  cursor: pointer;
}

.notice__action:hover {
  color: var(--fg);
}

.notice__action svg {
  width: 14px;
  height: 14px;
  stroke-width: 2.2;
}
</style>
