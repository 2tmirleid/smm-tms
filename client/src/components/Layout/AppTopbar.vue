<template>
  <header class="topbar">
    <button class="topbar__nav" type="button" :title="navCollapsed ? 'Развернуть меню' : 'Свернуть меню'" :aria-label="navCollapsed ? 'Развернуть меню' : 'Свернуть меню'" :aria-expanded="!navCollapsed" @click="toggleNav">
      <SidebarIcon/>
    </button>
    <nav class="breadcrumbs" aria-label="Навигационная цепочка">
      <template v-for="(crumb, i) in crumbs" :key="i">
        <span v-if="i" class="breadcrumbs__sep" aria-hidden="true">/</span>
        <RouterLink v-if="crumb.to && i < crumbs.length - 1" class="breadcrumbs__item breadcrumbs__link" :to="crumb.to">{{ crumb.label }}</RouterLink>
        <span v-else class="breadcrumbs__item" :class="{ 'breadcrumbs__item--current': i === crumbs.length - 1 }">{{ crumb.label }}</span>
      </template>
    </nav>
    <span class="topbar__spacer"></span>
    <NotificationBell/>
  </header>
</template>

<script>
import {mapActions, mapState} from "pinia";
import {useUiStore} from "@/stores/ui";
import NotificationBell from "@/components/inbox/NotificationBell.vue";
import SidebarIcon from "@/components/Icons/SidebarIcon.vue";

export default {
  name: 'AppTopbar',
  components: {NotificationBell, SidebarIcon},

  computed: {
    ...mapState(useUiStore, ['navCollapsed']),

    // meta.breadcrumbs — массив или функция от маршрута (для крошек с параметрами); строка — крошка без ссылки
    crumbs() {
      const crumbs = this.$route.meta.breadcrumbs ?? []
      return (typeof crumbs === 'function' ? crumbs(this.$route) : crumbs)
          .map((crumb) => (typeof crumb === 'string' ? { label: crumb, to: null } : crumb))
    },
  },

  methods: {
    ...mapActions(useUiStore, ['toggleNav']),
  },
}
</script>

<style scoped>
.topbar {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  height: var(--h-topbar);
  padding: 0 var(--sp-7);
  border-bottom: 1px solid var(--border);
}

.topbar__spacer {
  flex: 1;
}

/* Свернуть и развернуть главный сайдбар — значок слева от крошек, как в макетах P1 и O1 */
.topbar__nav {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  margin: 0 10px 0 -8px;
  padding: 0;
  border: 0;
  border-radius: var(--r-md);
  background: none;
  color: var(--fg-icon);
  cursor: pointer;
}

.topbar__nav:hover {
  background: var(--bg-selected);
  color: var(--fg);
}

.topbar__nav svg {
  width: 18px;
  height: 18px;
}

.breadcrumbs__link {
  text-decoration: none;
}

.breadcrumbs__link:hover {
  color: var(--fg);
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: var(--border-dashed);
}

.breadcrumbs {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: var(--text-ui);
}

.breadcrumbs__item {
  color: var(--fg-muted);
}

.breadcrumbs__item--current {
  color: var(--fg);
  font-weight: 500;
}

.breadcrumbs__sep {
  color: var(--border-dashed);
}
</style>
