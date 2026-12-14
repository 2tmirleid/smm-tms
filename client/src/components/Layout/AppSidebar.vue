<template>
  <aside class="sidebar scroll-dark" :class="{ 'sidebar--collapsed': collapsed }">
    <div class="sidebar__top">
      <ProjectSwitcher/>

      <!-- Разделы проекта (макеты J1/J2). Остальные пункты макета появятся вместе с разделами -->
      <nav v-if="current" class="sidebar__sections">
        <template v-if="!wikiOnly">
          <RouterLink
              :to="{ name: 'tasks', params: { key: current.key } }"
              class="nav-item nav-item--section"
              :title="collapsed ? 'Задачи' : null"
              :class="{ 'nav-item--active': $route.meta.section === 'tasks' }"
          >
            <TaskListIcon/>
            <span class="nav-item__label">Задачи</span>
          </RouterLink>
          <RouterLink
              :to="{ name: 'defects', params: { key: current.key } }"
              class="nav-item nav-item--section"
              :title="collapsed ? 'Дефекты' : null"
              :class="{ 'nav-item--active': $route.meta.section === 'defects' }"
          >
            <BugIcon/>
            <span class="nav-item__label">Дефекты</span>
            <span class="nav-item__count" title="Открытые">{{ current.openDefectsCount }}</span>
          </RouterLink>
          <RouterLink :to="{ name: 'roadmap', params: { key: current.key } }" class="nav-item nav-item--section"
                      :title="collapsed ? 'Роадмап' : null" :class="{ 'nav-item--active': $route.meta.section === 'roadmap' }">
            <PlanIcon/><span class="nav-item__label">Роадмап</span>
          </RouterLink>
          <RouterLink :to="{ name: 'diagrams', params: { key: current.key } }" class="nav-item nav-item--section"
                      :title="collapsed ? 'Диаграммы' : null" :class="{ 'nav-item--active': $route.meta.section === 'diagrams' }">
            <TableIcon/><span class="nav-item__label">Диаграммы</span>
          </RouterLink>
          <RouterLink :to="{ name: 'boards', params: { key: current.key } }" class="nav-item nav-item--section"
                      :title="collapsed ? 'Доски' : null" :class="{ 'nav-item--active': $route.meta.section === 'boards' }">
            <PencilIcon/><span class="nav-item__label">Доски</span>
          </RouterLink>
        </template>
        <RouterLink
            :to="{ name: 'wiki', params: { key: current.key } }"
            class="nav-item nav-item--section"
              :title="collapsed ? 'Вики' : null"
            :class="{ 'nav-item--active': $route.meta.section === 'wiki' }"
        >
          <BookIcon/>
          <span class="nav-item__label">Вики</span>
        </RouterLink>
        <RouterLink v-if="!wikiOnly" :to="{name:'notes',params:{key:current.key}}" class="nav-item nav-item--section" :class="{'nav-item--active':$route.meta.section==='notes'}"><PencilIcon/><span class="nav-item__label">Заметки</span></RouterLink>
      </nav>
    </div>

    <nav v-if="showAdministration" class="sidebar__nav">
      <RouterLink :to="{ name: 'admin' }" class="nav-item" :class="{ 'nav-item--active': isAdminSection }" :title="collapsed ? 'Администрирование' : null">
        <ShieldIcon/>
        <span class="nav-item__label">Администрирование</span>
      </RouterLink>
    </nav>

    <div class="user-card">
      <RouterLink :to="{ name: 'profile' }" class="user-card__link" active-class="user-card__link--active" :title="collapsed ? name : null">
        <UserAvatar :user="user" :size="28"/>
        <span class="user-card__text">
          <span class="user-card__name">{{ name }}</span>
          <span v-if="user.position" class="user-card__position">{{ user.position }}</span>
        </span>
      </RouterLink>

      <button class="user-card__logout" type="button" aria-label="Выйти" title="Выйти" @click="onLogout">
        <LogOutIcon/>
      </button>
    </div>
  </aside>
</template>

<script>
import {mapActions, mapState} from "pinia";
import {useAuthStore} from "@/stores/auth";
import {useProjectsStore} from "@/stores/projects";
import {useUiStore} from "@/stores/ui";
import {fullName} from "@/utils/user";
import {canAdminister, isWikiOnly} from "@/utils/access";
import {getErrorMessage} from "@/api/http";
import {TOAST} from "@/utils/consts";
import UserAvatar from "@/components/UserAvatar.vue";
import LogOutIcon from "@/components/Icons/LogOutIcon.vue";
import ShieldIcon from "@/components/Icons/ShieldIcon.vue";
import FolderClosedIcon from "@/components/Icons/FolderClosedIcon.vue";
import PlanIcon from "@/components/Icons/PlanIcon.vue";
import TableIcon from "@/components/Icons/TableIcon.vue";
import TaskListIcon from "@/components/Icons/TaskListIcon.vue";
import BugIcon from "@/components/Icons/BugIcon.vue";
import PencilIcon from "@/components/Icons/PencilIcon.vue";
import BookIcon from "@/components/Icons/BookIcon.vue";
import ProjectSwitcher from "@/components/Layout/ProjectSwitcher.vue";

export default {
  name: 'AppSidebar',
  components: {PlanIcon, TableIcon, TaskListIcon, UserAvatar, LogOutIcon, ShieldIcon, FolderClosedIcon, BugIcon, BookIcon, PencilIcon, ProjectSwitcher},

  computed: {
    ...mapState(useAuthStore, ['user']),
    ...mapState(useProjectsStore, ['led', 'current']),
    ...mapState(useUiStore, {collapsed: 'navCollapsed'}),
    name() {
      return fullName(this.user)
    },
    showAdministration() {
      return canAdminister(this.user, this.led)
    },
    isAdminSection() {
      return this.$route.path.startsWith('/admin')
    },

    // «Участнику» в проекте — только «Вики»
    wikiOnly() {
      return isWikiOnly(this.user, this.current)
    },
  },

  methods: {
    ...mapActions(useAuthStore, ['logout']),

    async onLogout() {
      try {
        await this.logout()
        this.$router.push({ name: 'login' })
      } catch (error) {
        this.$toast.error(TOAST.TITLES.AUTH.LOGOUT_ERROR, getErrorMessage(error))
      }
    },
  },
}
</script>

<style scoped>
.sidebar {
  position: sticky;
  top: 0;
  /* Меню проектов в свёрнутом сайдбаре шире его — поверх страницы */
  z-index: 30;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  width: var(--w-nav);
  height: 100dvh;
  padding-bottom: 14px;
  background: var(--sidebar-bg);
}

/* Переключатель проекта сверху, меню и карточка пользователя прижаты к низу */
.sidebar__top {
  flex: 1;
}

/* Нижнее меню отделено линией, как «Настройки проекта» в макете */
.sidebar__nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0 12px 4px;
  padding-top: 12px;
  border-top: 1px solid var(--sidebar-divider);
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  height: 36px;
  padding: 0 11px;
  border-radius: var(--r-md);
  font-size: var(--text-sm);
  color: var(--sidebar-nav-fg);
  text-decoration: none;
}

.nav-item svg {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  color: var(--sidebar-nav-icon);
}

/* Разделы проекта под переключателем — размеры из макетов J1/J2 */
.sidebar__sections {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 18px 12px 0;
}

.nav-item--section {
  gap: 11px;
  height: 34px;
  padding: 0 10px;
  font-size: var(--text-sm);
}

.nav-item--section svg {
  width: 17px;
  height: 17px;
}

.nav-item__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.nav-item__count {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--sidebar-fg-muted);
}

.nav-item:hover {
  background: var(--sidebar-raised);
  color: var(--sidebar-fg);
}

.nav-item--active {
  background: var(--sidebar-raised);
  color: var(--sidebar-fg);
}

.nav-item--active svg {
  color: var(--sidebar-fg);
}

/* Та же полоска у края сайдбара, что у карточки пользователя */
.nav-item--active::before,
.user-card__link--active::before {
  content: '';
  position: absolute;
  left: -12px;
  top: 50%;
  width: 3px;
  height: 28px;
  border-radius: 0 2px 2px 0;
  background: var(--sidebar-marker);
  transform: translateY(-50%);
}

.user-card {
  display: flex;
  align-items: center;
  margin: 0 12px;
  border-radius: 8px;
  background: var(--sidebar-card-bg);
}

.user-card__link {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 4px 8px 10px;
  color: inherit;
  text-decoration: none;
}

.user-card__text {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.user-card__name,
.user-card__position {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.user-card__name {
  font-size: var(--text-sm);
  font-weight: 500;
  line-height: 1.15;
  color: var(--sidebar-fg);
}

.user-card__position {
  font-size: var(--text-label);
  line-height: 1.15;
  color: var(--sidebar-fg-muted);
}

.user-card__logout {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  margin-right: 6px;
  padding: 0;
  border: 0;
  border-radius: var(--r-ctrl);
  background: none;
  color: var(--sidebar-fg-muted);
  cursor: pointer;
}

.user-card__logout:hover {
  background: rgba(255, 255, 255, .08);
  color: var(--sidebar-fg);
}

.user-card__logout svg {
  width: 16px;
  height: 16px;
}

/* Свёрнутый сайдбар — одни значки: подписи, счётчики и карточка пользователя прячутся, названия — в подсказках */
.sidebar--collapsed {
  width: var(--w-nav-collapsed);
}

.sidebar--collapsed .nav-item {
  justify-content: center;
  padding: 0;
}

.sidebar--collapsed .nav-item__label,
.sidebar--collapsed .nav-item__count,
.sidebar--collapsed .user-card__text {
  display: none;
}

.sidebar--collapsed .sidebar__sections,
.sidebar--collapsed .sidebar__nav,
.sidebar--collapsed .user-card {
  margin-right: 10px;
  margin-left: 10px;
}

.sidebar--collapsed .user-card {
  flex-direction: column;
  gap: 2px;
  padding: 6px 0;
}

.sidebar--collapsed .user-card__link {
  flex: none;
  padding: 2px;
}

.sidebar--collapsed .user-card__logout {
  margin: 0;
}

.sidebar--collapsed .nav-item--active::before,
.sidebar--collapsed .user-card__link--active::before {
  left: -10px;
}

.sidebar--collapsed :deep(.switcher) {
  margin-right: 10px;
  margin-left: 10px;
}

.sidebar--collapsed :deep(.switcher__button) {
  justify-content: center;
  padding: 0;
}

.sidebar--collapsed :deep(.switcher__text),
.sidebar--collapsed :deep(.switcher__chevron) {
  display: none;
}

/* Меню проектов — шире самого сайдбара */
.sidebar--collapsed :deep(.menu) {
  right: auto;
  width: 260px;
}
</style>
