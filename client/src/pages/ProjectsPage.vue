<template>
  <section class="projects">
    <header class="projects__header">
      <h1 class="projects__title">Проекты</h1>
      <button v-if="isAdmin" class="btn-primary" type="button" @click="isCreating = true">
        <PlusIcon/>
        Создать проект
      </button>
    </header>

    <div v-if="projects.length" class="grid">
      <article
          v-for="project in projects"
          :key="project.id"
          class="card"
          :class="{ 'card--current': project.key === current?.key }"
          tabindex="0"
          @click="select(project.key)"
          @keydown.enter="select(project.key)"
      >
        <header class="card__head">
          <ProjectTile :name="project.name" :color="project.color" :avatar-url="project.avatarUrl" :size="36"/>
          <span class="card__title">
            <span class="card__name">{{ project.name }}</span>
            <span class="card__key">{{ project.key }}</span>
          </span>
          <span v-if="project.key === current?.key" class="card__current">Текущий</span>
        </header>

        <p v-if="project.description" class="card__description">{{ project.description }}</p>


        <footer class="card__foot">
          <span v-if="project.lead" class="card__lead" :title="`Лид: ${fullName(project.lead)}`">
            <UserAvatar :user="project.lead" :size="22"/>
            {{ fullName(project.lead) }}
          </span>
          <span class="card__members">{{ membersLabel(project.membersCount) }}</span>
          <ProjectRoleChip v-if="project.myRole" :role="project.myRole"/>
          <RouterLink
              v-if="canManage(project)"
              :to="{ name: 'admin-project', params: { key: project.key } }"
              class="card__manage"
              @click.stop
          >
            Настройки
          </RouterLink>
        </footer>
      </article>
    </div>

    <p v-else-if="loaded" class="empty">
      {{ isAdmin ? 'Проектов пока нет — создайте первый.' : 'Вас пока не добавили ни в один проект. Обратитесь к администратору.' }}
    </p>

    <CreateProjectModal v-if="isCreating" @created="onCreated" @close="isCreating = false"/>
  </section>
</template>

<script>
import {mapActions, mapState} from "pinia";
import {useAuthStore} from "@/stores/auth";
import {useProjectsStore} from "@/stores/projects";
import {isAdmin} from "@/utils/access";
import {fullName, membersLabel} from "@/utils/user";
import {TOAST} from "@/utils/consts";
import UserAvatar from "@/components/UserAvatar.vue";
import ProjectTile from "@/components/projects/ProjectTile.vue";
import ProjectRoleChip from "@/components/projects/ProjectRoleChip.vue";
import CreateProjectModal from "@/components/projects/CreateProjectModal.vue";
import PlusIcon from "@/components/Icons/PlusIcon.vue";

export default {
  name: 'ProjectsPage',
  components: {UserAvatar, ProjectTile, ProjectRoleChip, CreateProjectModal, PlusIcon},

  data() {
    return { isCreating: false }
  },

  computed: {
    ...mapState(useAuthStore, ['user']),
    ...mapState(useProjectsStore, {projects: 'items', current: 'current', loaded: 'loaded'}),
    isAdmin() {
      return isAdmin(this.user)
    },
  },

  created() {
    // Свежий список: проекты могли поменяться, пока пользователь был на других страницах
    this.refreshProjects().catch(() => {})
  },

  methods: {
    ...mapActions(useProjectsStore, {select: 'select', refreshProjects: 'load'}),
    fullName,
    membersLabel,

    canManage(project) {
      return this.isAdmin || project.myRole === 'lead'
    },

    async onCreated(project) {
      this.isCreating = false
      this.$toast.success(TOAST.TITLES.PROJECTS.CREATED)
      await this.refreshProjects()
      this.select(project.key)
      this.$router.push({ name: 'admin-project', params: { key: project.key } })
    },
  },
}
</script>

<style scoped>
.projects {
  padding: 28px var(--sp-7) var(--sp-8);
}

.projects__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--sp-6);
}

.projects__title {
  margin: 0;
  font-size: var(--text-h1);
  font-weight: 600;
  letter-spacing: -.015em;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: var(--sp-4);
}

.card {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  padding: var(--sp-5);
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--bg);
  cursor: pointer;
  outline: none;
}

.card:hover,
.card:focus-visible {
  border-color: var(--border-dashed);
  box-shadow: 0 4px 16px rgba(26, 26, 28, .06);
}

.card--current {
  border-color: var(--brand-fill);
}

.card__head {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.card__title {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.card__name {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--fg);
}

.card__key {
  font-family: var(--font-mono);
  font-size: var(--text-label);
  color: var(--fg-muted);
}

.card__current {
  font-size: var(--text-label);
  color: var(--brand);
}

.card__description {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin: 0;
  font-size: var(--text-sm);
  line-height: var(--leading-ui);
  color: var(--fg-secondary);
}

/* Итог последнего завершённого прогона */
.card__run {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 10px 12px;
  border-radius: var(--r-md);
  background: var(--bg-muted);
}

.card__run-head {
  font-size: 12.5px;
  color: var(--fg-muted);
}

.card__run-link {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--brand-fill);
  text-decoration: none;
}

.card__run-link:hover {
  text-decoration: underline;
}

.card__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-2) var(--sp-3);
  margin-top: auto;
  font-size: var(--text-xs);
  color: var(--fg-muted);
}

.card__lead {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--fg-strong-2);
}

.card__manage {
  margin-left: auto;
  color: var(--brand);
  text-decoration: none;
}

.card__manage:hover {
  text-decoration: underline;
}

.empty {
  margin: 0;
  color: var(--fg-muted);
}
</style>
