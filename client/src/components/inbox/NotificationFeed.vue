<template>
  <div class="feed" :class="{ 'feed--page': page }">
    <div class="feed__filters" role="tablist">
      <button
          v-for="item in NOTIFICATION_FILTERS"
          :key="item.key"
          class="feed__chip"
          :class="{ 'feed__chip--active': filter === item.key }"
          type="button"
          role="tab"
          :aria-selected="filter === item.key"
          @click="select(item.key)"
      >
        {{ item.label }}<span v-if="item.count && summary[item.count]" class="feed__chip-count">{{ summary[item.count] }}</span>
      </button>
    </div>

    <div ref="list" class="feed__list">
      <p v-if="error" class="feed__empty">{{ error }}</p>
      <p v-else-if="!loaded" class="feed__empty">Загружаем…</p>
      <p v-else-if="!items.length" class="feed__empty">{{ EMPTY[filter] }}</p>
      <template v-for="group in groups" :key="group.label">
        <div class="feed__day">{{ group.label }}</div>
        <NotificationItem
            v-for="notice in group.items"
            :key="notice.id"
            :notice="notice"
            :show-project="showProject"
            @open="open"
            @read="read"
            @unwatch="unwatch"
        />
      </template>
      <button v-if="hasMore" class="feed__more" type="button" :disabled="loading" @click="loadMore">
        {{ loading ? 'Загружаем…' : 'Показать ещё' }}
      </button>
    </div>
  </div>
</template>

<script>
import {mapActions, mapState} from "pinia";
import {listNotifications, markAllNotificationsRead, markNotificationRead, unwatchNotification} from "@/api/notifications";
import {getErrorMessage} from "@/api/http";
import {useNotificationsStore} from "@/stores/notifications";
import {groupByDay, NOTIFICATION_FILTERS} from "@/utils/notifications";
import NotificationItem from "@/components/inbox/NotificationItem.vue";

const EMPTY = {
  unread: 'Непрочитанных нет — всё прочитано',
  all: 'Уведомлений пока нет',
  mentions: 'Вас пока никто не упоминал',
  direct: 'Ничего не ждёт вашего ответа',
}

/**
 * Вкладки и список уведомлений по дням — общий для выпадающего списка у колокольчика и страницы «Все уведомления».
 * Клик открывает объект и отмечает прочитанным (emit open — закрыть список)
 */
export default {
  name: 'NotificationFeed',
  components: {NotificationItem},
  emits: ['open'],

  props: {
    /** Страница «Все уведомления»: шире, с названием проекта и без ограничения по высоте */
    page: { type: Boolean, default: false },
    showProject: { type: Boolean, default: false },
  },

  data() {
    return { NOTIFICATION_FILTERS, EMPTY, filter: 'unread', items: [], hasMore: false, loaded: false, loading: false, error: null }
  },

  computed: {
    ...mapState(useNotificationsStore, ['summary']),

    groups() {
      return groupByDay(this.items)
    },
  },

  created() {
    this.load()
  },

  methods: {
    ...mapActions(useNotificationsStore, ['refresh']),

    select(filter) {
      if (filter === this.filter) return
      this.filter = filter
      this.load()
    },

    async load() {
      const filter = this.filter
      this.loaded = false
      this.error = null
      try {
        const page = await listNotifications(filter)
        if (filter !== this.filter) return
        this.items = page.items
        this.hasMore = page.hasMore
        if (this.$refs.list) this.$refs.list.scrollTop = 0
      } catch (error) {
        this.error = getErrorMessage(error)
      } finally {
        this.loaded = true
      }
    },

    async loadMore() {
      this.loading = true
      try {
        const page = await listNotifications(this.filter, this.items.at(-1).id)
        this.items.push(...page.items)
        this.hasMore = page.hasMore
      } catch (error) {
        this.$toast.error('Не удалось загрузить уведомления', getErrorMessage(error))
      } finally {
        this.loading = false
      }
    },

    open(notice, route) {
      if (!notice.read) this.read(notice)
      this.$emit('open')
      this.$router.push(route)
    },

    // На «Непрочитанных» прочитанное остаётся видно до следующего открытия — иначе список прыгает под курсором
    async read(notice) {
      notice.read = true
      try {
        await markNotificationRead(notice.id)
      } catch {
        notice.read = false
      }
      this.refresh()
    },

    async readAll() {
      this.items.forEach((notice) => { notice.read = true })
      try {
        await markAllNotificationsRead()
      } catch (error) {
        this.$toast.error('Не удалось отметить прочитанными', getErrorMessage(error))
      }
      this.refresh()
    },

    async unwatch(notice) {
      try {
        await unwatchNotification(notice.id)
        this.$toast.success('Вы отписались', 'Новых уведомлений об этом больше не будет')
      } catch (error) {
        this.$toast.error('Не удалось отписаться', getErrorMessage(error))
      }
    },
  },
}
</script>

<style scoped>
.feed {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.feed__filters {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 0 16px 12px;
  border-bottom: 1px solid var(--border-soft);
}

.feed--page .feed__filters {
  padding: 0;
}

.feed__chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 10px;
  border: 0;
  border-radius: 13px;
  background: var(--bg);
  box-shadow: inset 0 0 0 1px var(--border-field);
  font: inherit;
  font-size: 12.5px;
  white-space: nowrap;
  color: var(--fg-label);
  cursor: pointer;
}

.feed__chip:hover {
  color: var(--fg);
}

.feed__chip--active,
.feed__chip--active:hover {
  background: var(--brand-soft);
  box-shadow: none;
  font-weight: 500;
  color: var(--brand-fill);
}

.feed__chip-count {
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  opacity: .75;
}

.feed__list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.feed--page .feed__list {
  margin-top: 14px;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 10px;
}

.feed--page .feed__filters {
  border-bottom: 0;
}

.feed__day {
  display: flex;
  align-items: center;
  height: 30px;
  padding: 0 16px;
  border-bottom: 1px solid var(--border-faint);
  background: var(--bg);
  font-size: 11.5px;
  font-weight: 500;
  letter-spacing: .05em;
  text-transform: uppercase;
  color: var(--fg-icon);
}

.feed__empty {
  margin: 0;
  padding: 28px 16px;
  font-size: var(--text-xs);
  text-align: center;
  color: var(--fg-muted);
}

.feed__more {
  display: block;
  width: 100%;
  height: 40px;
  border: 0;
  background: none;
  font: inherit;
  font-size: 13px;
  color: var(--brand-fill);
  cursor: pointer;
}

.feed__more:hover:not(:disabled) {
  background: var(--bg-muted);
}
</style>
