<template>
  <!-- v-if: после выхода user сбрасывается раньше, чем роутер уведёт со страницы -->
  <div v-if="user" class="layout" :class="{ 'layout--collapsed': navCollapsed }">
    <AppSidebar/>

    <div class="layout__main">
      <AppTopbar/>
      <main class="layout__content">
        <RouterView/>
      </main>
    </div>
  </div>
</template>

<script>
import {mapActions, mapState} from "pinia";
import {useAuthStore} from "@/stores/auth";
import {useProjectsStore} from "@/stores/projects";
import {useNotificationsStore} from "@/stores/notifications";
import {useUiStore} from "@/stores/ui";
import AppSidebar from "@/components/Layout/AppSidebar.vue";
import AppTopbar from "@/components/Layout/AppTopbar.vue";

export default {
  name: 'AppLayout',
  components: {AppSidebar, AppTopbar},

  computed: {
    ...mapState(useAuthStore, ['user']),
    ...mapState(useProjectsStore, ['loaded']),
    ...mapState(useUiStore, ['navCollapsed']),
  },

  watch: {
    // Колокольчик опрашивает сводку, пока есть сессия; вышли — перестаём
    user: {
      immediate: true,
      handler(user) {
        if (user) this.startNotifications()
        else this.stopNotifications()
      },
    },
  },

  created() {
    // Сайдбару нужны проекты пользователя: от них зависит, видно ли «Администрирование»
    if (!this.loaded) this.loadProjects().catch(() => {})
  },

  unmounted() {
    this.stopNotifications()
  },

  methods: {
    ...mapActions(useProjectsStore, {loadProjects: 'load'}),
    ...mapActions(useNotificationsStore, {startNotifications: 'start', stopNotifications: 'stop'}),
  },
}
</script>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: var(--w-nav) minmax(0, 1fr);
  min-height: 100dvh;
}

.layout--collapsed {
  grid-template-columns: var(--w-nav-collapsed) minmax(0, 1fr);
}

.layout__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.layout__content {
  flex: 1;
  display: flex;
  flex-direction: column;
}
</style>
