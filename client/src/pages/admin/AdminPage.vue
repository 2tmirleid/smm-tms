<template>
  <div class="admin">
    <header class="admin__header">
      <h1 class="admin__title">Администрирование</h1>

      <nav class="tabs">
        <RouterLink v-if="isAdmin" :to="{ name: 'admin-users' }" class="tabs__item" :class="activeFor('/admin/users')">
          Пользователи
        </RouterLink>
        <RouterLink :to="{ name: 'admin-projects' }" class="tabs__item" :class="activeFor('/admin/projects')">
          Проекты
        </RouterLink>
      </nav>
    </header>

    <RouterView/>
  </div>
</template>

<script>
import {mapState} from "pinia";
import {useAuthStore} from "@/stores/auth";
import {isAdmin} from "@/utils/access";

export default {
  name: 'AdminPage',

  computed: {
    ...mapState(useAuthStore, ['user']),
    isAdmin() {
      return isAdmin(this.user)
    },
  },

  methods: {
    // Вкладка активна и на вложенных страницах (например, /admin/projects/BILL)
    activeFor(prefix) {
      return { 'tabs__item--active': this.$route.path.startsWith(prefix) }
    },
  },
}
</script>

<style scoped>
.admin {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.admin__header {
  padding: 28px var(--sp-7) 0;
  border-bottom: 1px solid var(--border);
}

.admin__title {
  margin: 0 0 var(--sp-5);
  font-size: var(--text-h1);
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -.015em;
}

.tabs {
  display: flex;
  gap: var(--sp-6);
}

.tabs__item {
  margin-bottom: -1px;
  padding: 0 0 12px;
  border-bottom: 2px solid transparent;
  font-size: var(--text-ui);
  color: var(--fg-muted);
  text-decoration: none;
}

.tabs__item:hover {
  color: var(--fg);
}

.tabs__item--active,
.tabs__item--active:hover {
  border-bottom-color: var(--brand);
  color: var(--fg);
  font-weight: 500;
}
</style>
