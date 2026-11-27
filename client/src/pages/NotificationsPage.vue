<template>
  <div class="notifications">
    <header class="notifications__head">
      <div class="notifications__titles">
        <h1 class="notifications__title">Уведомления</h1>
        <p class="notifications__subtitle">
          События по всем вашим проектам. Приходят о том, что вы отслеживаете, — автор, владелец и участники обсуждения
          отслеживают сами; отписаться можно в меню уведомления или кнопкой «Отслеживать».
        </p>
      </div>
      <button v-if="summary.unread" class="btn" type="button" @click="$refs.feed.readAll()"><CheckIcon/>Прочитать все</button>
    </header>
    <NotificationFeed ref="feed" page show-project/>
  </div>
</template>

<script>
import {mapActions, mapState} from "pinia";
import {useNotificationsStore} from "@/stores/notifications";
import NotificationFeed from "@/components/inbox/NotificationFeed.vue";
import CheckIcon from "@/components/Icons/CheckIcon.vue";

/** «Все уведомления» (/notifications): те же вкладки, что у колокольчика, во всю страницу и с подгрузкой старых */
export default {
  name: 'NotificationsPage',
  components: {NotificationFeed, CheckIcon},

  computed: {
    ...mapState(useNotificationsStore, ['summary']),
  },

  created() {
    this.seen()
  },

  methods: {
    ...mapActions(useNotificationsStore, ['seen']),
  },
}
</script>

<style scoped>
.notifications {
  box-sizing: border-box;
  max-width: 880px;
  padding: var(--pad-page-y) var(--pad-page);
}

.notifications__head {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 22px;
}

.notifications__titles {
  flex: 1;
}

.notifications__title {
  margin: 0 0 6px;
  font-size: var(--text-h1);
  font-weight: 600;
  letter-spacing: -.015em;
}

.notifications__subtitle {
  max-width: 620px;
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.55;
  color: var(--fg-secondary);
}
</style>
