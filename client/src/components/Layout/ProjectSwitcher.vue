<template>
  <div class="switcher" @focusout="onFocusOut">
    <button
        class="switcher__button"
        type="button"
        :aria-expanded="isOpen"
        aria-haspopup="menu"
        @click="isOpen = !isOpen"
    >
      <template v-if="current">
        <ProjectTile :name="current.name" :color="current.color" :avatar-url="current.avatarUrl" :size="26"/>
        <span class="switcher__text">
          <span class="switcher__name">{{ current.name }}</span>
          <span class="switcher__sub">{{ current.key }}</span>
        </span>
      </template>
      <span v-else class="switcher__text">
        <span class="switcher__name">Нет проектов</span>
        <span class="switcher__sub">Вас пока никуда не добавили</span>
      </span>
      <ChevronDownIcon class="switcher__chevron"/>
    </button>

    <div v-if="isOpen" class="menu" role="menu">
      <button
          v-for="project in projects"
          :key="project.id"
          class="menu__item"
          type="button"
          role="menuitemradio"
          :aria-checked="project.key === current?.key"
          @click="choose(project)"
      >
        <ProjectTile :name="project.name" :color="project.color" :avatar-url="project.avatarUrl" :size="20"/>
        <span class="menu__name">{{ project.name }}</span>
        <CheckSmallIcon v-if="project.key === current?.key" class="menu__check"/>
      </button>

      <div v-if="projects.length" class="menu__divider"></div>

      <button v-if="isAdmin" class="menu__item menu__item--action" type="button" role="menuitem" @click="openCreate">
        <PlusIcon/>
        Создать проект
      </button>
      <RouterLink :to="{ name: 'projects' }" class="menu__item menu__item--action" role="menuitem" @click="isOpen = false">
        <FolderIcon/>
        Все проекты
      </RouterLink>
    </div>

    <CreateProjectModal v-if="isCreating" @created="onCreated" @close="isCreating = false"/>
  </div>
</template>

<script>
import {mapActions, mapState} from "pinia";
import {useAuthStore} from "@/stores/auth";
import {useProjectsStore} from "@/stores/projects";
import {isAdmin} from "@/utils/access";
import {TOAST} from "@/utils/consts";
import ProjectTile from "@/components/projects/ProjectTile.vue";
import CreateProjectModal from "@/components/projects/CreateProjectModal.vue";
import ChevronDownIcon from "@/components/Icons/ChevronDownIcon.vue";
import CheckSmallIcon from "@/components/Icons/CheckSmallIcon.vue";
import PlusIcon from "@/components/Icons/PlusIcon.vue";
import FolderIcon from "@/components/Icons/FolderIcon.vue";

export default {
  name: 'ProjectSwitcher',
  components: {ProjectTile, CreateProjectModal, ChevronDownIcon, CheckSmallIcon, PlusIcon, FolderIcon},

  data() {
    return { isOpen: false, isCreating: false }
  },

  computed: {
    ...mapState(useAuthStore, ['user']),
    ...mapState(useProjectsStore, {projects: 'items', current: 'current'}),
    isAdmin() {
      return isAdmin(this.user)
    },
  },

  methods: {
    ...mapActions(useProjectsStore, {select: 'select', refreshProjects: 'load'}),

    choose(project) {
      this.select(project.key)
      this.isOpen = false
    },

    openCreate() {
      this.isOpen = false
      this.isCreating = true
    },

    // Новый проект сразу становится текущим; дальше — добавить участников
    async onCreated(project) {
      this.isCreating = false
      this.$toast.success(TOAST.TITLES.PROJECTS.CREATED)
      await this.refreshProjects()
      this.select(project.key)
      this.$router.push({ name: 'admin-project', params: { key: project.key } })
    },

    onFocusOut(event) {
      if (!this.$el.contains(event.relatedTarget)) this.isOpen = false
    },
  },
}
</script>

<style scoped>
.switcher {
  position: relative;
  margin: 14px 12px 0;
}

.switcher__button {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  height: 44px;
  padding: 0 10px 0 8px;
  border: 0;
  border-radius: 8px;
  background: var(--sidebar-raised);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.switcher__button:hover {
  background: var(--sidebar-card-bg);
}

.switcher__text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.switcher__name,
.switcher__sub {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.switcher__name {
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: 1.2;
  color: var(--sidebar-fg);
}

.switcher__sub {
  font-size: var(--text-label);
  line-height: 1.25;
  color: var(--sidebar-fg-muted);
}

.switcher__chevron {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  color: var(--sidebar-fg-muted);
}

/* ============ МЕНЮ ============ */
.menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  padding: 4px;
  border: 1px solid var(--sidebar-divider);
  border-radius: 8px;
  background: var(--sidebar-raised);
  box-shadow: 0 10px 28px rgba(0, 0, 0, .35);
}

.menu__item {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 34px;
  padding: 0 8px;
  border: 0;
  border-radius: var(--r-ctrl);
  background: none;
  color: var(--sidebar-nav-fg);
  font: inherit;
  font-size: var(--text-sm);
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}

.menu__item:hover {
  background: var(--sidebar-card-bg);
  color: var(--sidebar-fg);
}

.menu__name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* Доля пройденного в последнем завершённом прогоне */
.menu__run {
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--sidebar-fg-muted);
}

.menu__run-dot {
  width: 6px;
  height: 6px;
  margin-right: 2px;
  border-radius: var(--r-pill);
  background: var(--run-strip-passed);
}

.menu__check {
  width: 15px;
  height: 15px;
  color: var(--sidebar-marker);
}

.menu__item--action svg {
  width: 15px;
  height: 15px;
  margin: 0 2px;
  color: var(--sidebar-nav-icon);
}

.menu__divider {
  height: 1px;
  margin: 4px 0;
  background: var(--sidebar-divider);
}
</style>
