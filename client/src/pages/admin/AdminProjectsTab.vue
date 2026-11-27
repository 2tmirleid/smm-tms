<template>
  <section class="projects">
    <div class="toolbar">
      <label v-if="isAdmin" class="toggle">
        <input v-model="showArchived" type="checkbox">
        Показывать архивные
      </label>
      <span v-else class="toolbar__hint">Проекты, где вы лид</span>

      <button v-if="isAdmin" class="btn-primary" type="button" @click="isCreating = true">
        <PlusIcon/>
        Создать проект
      </button>
    </div>

    <div class="table" role="table" aria-label="Проекты">
      <div class="row row-head table__row" role="row">
        <span role="columnheader">Проект</span>
        <span role="columnheader">Лид</span>
        <span role="columnheader">Участники</span>
        <span role="columnheader">Статус</span>
        <span role="columnheader"></span>
      </div>

      <RouterLink
          v-for="project in visible"
          :key="project.id"
          :to="{ name: 'admin-project', params: { key: project.key } }"
          class="row table__row table__row--link"
          :class="{ 'table__row--archived': project.archived }"
          role="row"
      >
        <span class="project">
          <ProjectTile :name="project.name" :color="project.color" :avatar-url="project.avatarUrl"/>
          <span class="project__text">
            <span class="project__name">{{ project.name }}</span>
            <span class="project__key">{{ project.key }}</span>
          </span>
        </span>

        <span v-if="project.lead" class="lead">
          <UserAvatar :user="project.lead" :size="24"/>
          <span class="lead__name">{{ fullName(project.lead) }}</span>
        </span>
        <span v-else class="cell-muted">—</span>

        <span>{{ project.membersCount }}</span>

        <span class="status">
          <span class="dot" :class="project.archived ? 'dot-idle' : 'dot-passed'"></span>
          {{ project.archived ? 'В архиве' : 'Активен' }}
        </span>

        <span class="open">Управлять</span>
      </RouterLink>

      <p v-if="isLoaded && !visible.length" class="empty">
        {{ isAdmin ? 'Проектов пока нет' : 'Вы пока не лид ни одного проекта' }}
      </p>
    </div>

    <CreateProjectModal v-if="isCreating" @created="onCreated" @close="isCreating = false"/>
  </section>
</template>

<script>
import {mapActions, mapState} from "pinia";
import {useAuthStore} from "@/stores/auth";
import {useProjectsStore} from "@/stores/projects";
import {listProjects} from "@/api/projects";
import {getErrorMessage} from "@/api/http";
import {TOAST} from "@/utils/consts";
import {isAdmin} from "@/utils/access";
import {fullName} from "@/utils/user";
import UserAvatar from "@/components/UserAvatar.vue";
import ProjectTile from "@/components/projects/ProjectTile.vue";
import CreateProjectModal from "@/components/projects/CreateProjectModal.vue";
import PlusIcon from "@/components/Icons/PlusIcon.vue";

export default {
  name: 'AdminProjectsTab',
  components: {UserAvatar, ProjectTile, CreateProjectModal, PlusIcon},

  data() {
    return { projects: [], isLoaded: false, showArchived: false, isCreating: false }
  },

  computed: {
    ...mapState(useAuthStore, ['user']),
    isAdmin() {
      return isAdmin(this.user)
    },
    // Админ управляет всеми проектами, лид — только своими
    visible() {
      return this.isAdmin ? this.projects : this.projects.filter((project) => project.myRole === 'lead')
    },
  },

  watch: {
    showArchived() {
      this.load()
    },
  },

  created() {
    this.load()
  },

  methods: {
    ...mapActions(useProjectsStore, {refreshProjects: 'load'}),
    fullName,

    async load() {
      try {
        this.projects = await listProjects({ includeArchived: this.isAdmin && this.showArchived })
        this.isLoaded = true
      } catch (error) {
        this.$toast.error(TOAST.TITLES.PROJECTS.LOAD_ERROR, getErrorMessage(error))
      }
    },

    async onCreated(project) {
      this.isCreating = false
      this.$toast.success(TOAST.TITLES.PROJECTS.CREATED)
      await this.refreshProjects()
      this.$router.push({ name: 'admin-project', params: { key: project.key } })
    },
  },
}
</script>

<style scoped>
.projects {
  padding: var(--sp-6) var(--sp-7) var(--sp-8);
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-4);
  min-height: var(--h-btn);
  margin-bottom: var(--sp-4);
}

.toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: var(--text-sm);
  color: var(--fg-strong-2);
  cursor: pointer;
}

.toolbar__hint {
  font-size: var(--text-sm);
  color: var(--fg-muted);
}

.table__row {
  grid-template-columns: minmax(220px, 2fr) minmax(180px, 1.5fr) 110px 130px 100px;
  padding: 11px 8px;
}

.table__row:not(.row-head) {
  font-size: var(--text-ui);
  color: var(--fg-strong-2);
}

.table__row--link {
  text-decoration: none;
}

.table__row--link:hover {
  background: var(--bg-muted);
}

.table__row--archived .project,
.table__row--archived .lead {
  opacity: .55;
}

.project,
.lead {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  min-width: 0;
}

.project__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.project__name,
.lead__name {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.project__name {
  font-weight: 500;
  color: var(--fg);
}

.project__key {
  font-family: var(--font-mono);
  font-size: var(--text-label);
  color: var(--fg-muted);
}

.status {
  display: flex;
  align-items: center;
  gap: 8px;
}

.open {
  justify-self: end;
  font-size: var(--text-sm);
  color: var(--brand);
}

.last-run {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.last-run__caption {
  font-size: 12px;
  color: var(--fg-icon);
}

.cell-muted {
  color: var(--fg-muted);
}

.empty {
  margin: 0;
  padding: var(--sp-6) 8px;
  border-top: 1px solid var(--border-soft);
  color: var(--fg-muted);
}
</style>
