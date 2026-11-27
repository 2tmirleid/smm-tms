<template>
  <section v-if="project" class="page">
    <RouterLink :to="{ name: 'admin-projects' }" class="back">← Все проекты</RouterLink>

    <header class="head">
      <span class="head__tile">
        <ProjectTile :name="project.name" :color="project.color" :avatar-url="project.avatarUrl" :size="44"/>
        <AvatarUploadButton :upload="uploadAvatar" :size="24" @uploaded="onAvatarUploaded"/>
      </span>
      <div class="head__text">
        <h2 class="head__title">{{ project.name }}</h2>
        <span class="head__meta">
          <span class="head__key">{{ project.key }}</span>
          <span v-if="project.archived" class="chip chip-sm">В архиве</span>
        </span>
      </div>
      <button v-if="isAdmin" class="btn" type="button" :disabled="isBusy" @click="toggleArchive">
        <ArchiveIcon/>
        {{ project.archived ? 'Вернуть из архива' : 'Отправить в архив' }}
      </button>
    </header>

    <!-- ============ ОСНОВНОЕ ============ -->
    <section class="block">
      <h3 class="block__title">Основное</h3>

      <form class="settings" novalidate @submit.prevent="saveSettings">
        <label class="settings__field">
          <span class="field-label">Название</span>
          <input v-model="form.name" class="field field-compact" autocomplete="off">
        </label>
        <label class="settings__field">
          <span class="field-label">Ключ</span>
          <input class="field field-compact" :value="project.key" disabled>
        </label>
        <label class="settings__field settings__field--wide">
          <span class="field-label">Описание</span>
          <textarea v-model="form.description" class="field" rows="3"></textarea>
        </label>
        <div class="settings__field settings__field--wide">
          <span class="field-label">Цвет плашки</span>
          <ProjectColorPicker v-model="form.color"/>
        </div>
        <div class="settings__actions">
          <button class="btn-primary" type="submit" :disabled="!isDirty || isBusy">Сохранить</button>
        </div>
      </form>
    </section>

    <!-- ============ УЧАСТНИКИ ============ -->
    <section class="block">
      <div class="block__head">
        <h3 class="block__title">Участники <span class="block__count">{{ members.length }}</span></h3>
        <button class="btn btn-sm" type="button" @click="isTransferring = true">
          <CrownIcon/>
          Сменить лида
        </button>
      </div>

      <form class="add" novalidate @submit.prevent="add">
        <UserPicker v-model="candidate" :search="searchCandidates" class="add__picker"/>
        <SelectField v-model="newRole" :options="roleOptions" aria-label="Роль нового участника"/>
        <button class="btn-primary" type="submit" :disabled="!candidate || isBusy">Добавить</button>
      </form>

      <ul class="members">
        <li v-for="member in members" :key="member.user.id" class="member" :class="{ 'member--blocked': !member.user.active }">
          <UserAvatar :user="member.user" :size="32"/>
          <span class="member__text">
            <span class="member__name">
              {{ fullName(member.user) }}
              <span v-if="!member.user.active" class="member__blocked">заблокирован</span>
            </span>
            <span class="member__email">{{ member.user.email }}</span>
          </span>

          <ProjectRoleChip v-if="member.role === 'lead'" role="lead" class="member__role"/>
          <SelectField
              v-else
              class="member__role-select"
              :model-value="member.role"
              :options="roleOptions"
              :aria-label="`Роль: ${fullName(member.user)}`"
              @update:model-value="(role) => changeRole(member, role)"
          />

          <span class="member__since">{{ sinceShort(member.joinedAt) }}</span>

          <button
              v-if="member.role !== 'lead'"
              class="icon-btn"
              type="button"
              title="Убрать из проекта"
              @click="removing = member"
          >
            <TrashIcon/>
          </button>
          <span v-else class="member__spacer"></span>
        </li>
      </ul>
    </section>

    <!-- ============ GITLAB CI ============ -->

    <TransferLeadModal
        v-if="isTransferring"
        :project-key="project.key"
        :members="members"
        @transferred="onTransferred"
        @close="isTransferring = false"
    />

    <BaseModal v-if="removing" title="Убрать из проекта?" @close="removing = null">
      <p class="confirm-text">
        <b>{{ fullName(removing.user) }}</b> потеряет доступ к проекту «{{ project.name }}».
        Вернуть доступ можно, снова добавив участника в проект.
      </p>
      <template #footer>
        <button class="btn" type="button" @click="removing = null">Отмена</button>
        <button class="btn-danger" type="button" :disabled="isBusy" @click="remove">Убрать</button>
      </template>
    </BaseModal>
  </section>
</template>

<script>
import {mapActions, mapState} from "pinia";
import {useAuthStore} from "@/stores/auth";
import {useProjectsStore} from "@/stores/projects";
import {
  addMember,
  getProject,
  listCandidates,
  listMembers,
  removeMember,
  setProjectArchived,
  updateMemberRole,
  updateProject,
  uploadProjectAvatar,
} from "@/api/projects";
import {getErrorMessage} from "@/api/http";
import {MEMBER_ROLES, PROJECT_ROLE_HINTS, PROJECT_ROLES, TOAST} from "@/utils/consts";
import {isAdmin} from "@/utils/access";
import {fullName} from "@/utils/user";
import {sinceShort} from "@/utils/date";
import {optionsOf} from "@/utils/options";
import BaseModal from "@/components/BaseModal.vue";
import UserAvatar from "@/components/UserAvatar.vue";
import UserPicker from "@/components/UserPicker.vue";
import SelectField from "@/components/SelectField.vue";
import AvatarUploadButton from "@/components/AvatarUploadButton.vue";
import ProjectTile from "@/components/projects/ProjectTile.vue";
import ProjectRoleChip from "@/components/projects/ProjectRoleChip.vue";
import ProjectColorPicker from "@/components/projects/ProjectColorPicker.vue";
import TransferLeadModal from "@/components/projects/TransferLeadModal.vue";
import ArchiveIcon from "@/components/Icons/ArchiveIcon.vue";
import CrownIcon from "@/components/Icons/CrownIcon.vue";
import TrashIcon from "@/components/Icons/TrashIcon.vue";

export default {
  name: 'AdminProjectPage',
  components: {
    BaseModal, UserAvatar, AvatarUploadButton, UserPicker, SelectField, ProjectTile, ProjectRoleChip, ProjectColorPicker, TransferLeadModal,
    ArchiveIcon, CrownIcon, TrashIcon,
  },

  props: {
    projectKey: { type: String, required: true },
  },

  data() {
    return {
      roleOptions: optionsOf(PROJECT_ROLES, MEMBER_ROLES, PROJECT_ROLE_HINTS),
      project: null,
      members: [],
      form: { name: '', description: '', color: 'indigo' },
      candidate: null,
      newRole: 'qa',
      isBusy: false,
      isTransferring: false,
      removing: null,
    }
  },

  computed: {
    ...mapState(useAuthStore, ['user']),
    isAdmin() {
      return isAdmin(this.user)
    },
    isDirty() {
      const p = this.project
      return this.form.name.trim() !== p.name
          || this.form.description.trim() !== (p.description ?? '')
          || this.form.color !== p.color
    },
  },

  watch: {
    projectKey: {
      immediate: true,
      handler() {
        this.load()
      },
    },
  },

  methods: {
    ...mapActions(useProjectsStore, {refreshProjects: 'load'}),
    fullName,
    sinceShort,

    async load() {
      try {
        const [project, members] = await Promise.all([getProject(this.projectKey), listMembers(this.projectKey)])
        // Участник без роли лида может открыть ссылку, но управлять не может — уводим к списку
        if (!this.isAdmin && project.myRole !== 'lead') {
          this.$router.replace({ name: 'admin-projects' })
          return
        }
        this.setProject(project)
        this.members = members
      } catch (error) {
        this.$toast.error(TOAST.TITLES.PROJECTS.LOAD_ERROR, getErrorMessage(error))
        this.$router.replace({ name: 'admin-projects' })
      }
    },

    uploadAvatar(file) {
      return uploadProjectAvatar(this.project.key, file)
    },

    // Только картинку: несохранённые правки названия и описания в форме не трогаем
    onAvatarUploaded(project) {
      this.project.avatarUrl = project.avatarUrl
      this.refreshProjects()
    },

    setProject(project) {
      this.project = project
      this.form = { name: project.name, description: project.description ?? '', color: project.color }
    },

    // Общая обёртка для действий: блокирует кнопки, показывает итог, обновляет проекты в сайдбаре
    async run(action, successTitle) {
      this.isBusy = true
      try {
        await action()
        if (successTitle) this.$toast.success(successTitle)
        await this.refreshProjects()
        return true
      } catch (error) {
        this.$toast.error(TOAST.TITLES.PROJECTS.ACTION_ERROR, getErrorMessage(error))
        return false
      } finally {
        this.isBusy = false
      }
    },

    saveSettings() {
      if (!this.form.name.trim()) {
        this.$toast.error(TOAST.TITLES.PROJECTS.SAVE_ERROR, TOAST.DESCRIPTIONS.UNFILLED_FIELDS, ['Название'])
        return
      }
      return this.run(async () => {
        this.setProject(await updateProject(this.project.key, {
          name: this.form.name.trim(),
          description: this.form.description.trim() || null,
          color: this.form.color,
        }))
      }, TOAST.TITLES.PROJECTS.SAVED)
    },

    toggleArchive() {
      const archived = !this.project.archived
      return this.run(async () => {
        this.setProject(await setProjectArchived(this.project.key, archived))
      }, archived ? TOAST.TITLES.PROJECTS.ARCHIVED : TOAST.TITLES.PROJECTS.UNARCHIVED)
    },

    searchCandidates(term) {
      return listCandidates(this.project.key, term)
    },

    add() {
      return this.run(async () => {
        await addMember(this.project.key, this.candidate.id, this.newRole)
        this.members = await listMembers(this.project.key)
        this.candidate = null
      }, TOAST.TITLES.PROJECTS.MEMBER_ADDED)
    },

    // Список показывает member.role: не вышло — роль на экране так и останется прежней
    async changeRole(member, role) {
      await this.run(async () => {
        const updated = await updateMemberRole(this.project.key, member.user.id, role)
        member.role = updated.role
      }, TOAST.TITLES.PROJECTS.ROLE_CHANGED)
    },

    async remove() {
      const done = await this.run(async () => {
        await removeMember(this.project.key, this.removing.user.id)
        this.members = this.members.filter((member) => member.user.id !== this.removing.user.id)
      }, TOAST.TITLES.PROJECTS.MEMBER_REMOVED)
      if (done) this.removing = null
    },

    async onTransferred(members) {
      this.isTransferring = false
      this.members = members
      this.$toast.success(TOAST.TITLES.PROJECTS.LEAD_CHANGED)
      await this.refreshProjects()
      // Бывший лид (не админ) больше не управляет проектом — уходим из настроек
      const stillManager = this.isAdmin || members.some((m) => m.user.id === this.user.id && m.role === 'lead')
      if (!stillManager) this.$router.replace({ name: 'admin' })
    },
  },
}
</script>

<style scoped>
.page {
  max-width: 880px;
  padding: var(--sp-5) var(--sp-7) var(--sp-8);
}

.back {
  display: inline-block;
  margin-bottom: var(--sp-4);
  font-size: var(--text-sm);
  color: var(--fg-muted);
  text-decoration: none;
}

.back:hover {
  color: var(--fg);
}

.head {
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  margin-bottom: var(--sp-6);
}

.head__tile {
  position: relative;
  display: flex;
}

.head__text {
  flex: 1;
  min-width: 0;
}

.head__title {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  letter-spacing: -.01em;
}

.head__meta {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  margin-top: 2px;
}

.head__key {
  font-family: var(--font-mono);
  font-size: var(--text-mono);
  color: var(--fg-muted);
}

.block {
  margin-bottom: var(--sp-7);
}

.block__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.block__title {
  margin: 0 0 var(--sp-4);
  font-size: var(--text-h2);
  font-weight: 600;
}

.block__head .block__title {
  margin-bottom: 0;
}

.block__count {
  margin-left: 4px;
  font-weight: 400;
  color: var(--fg-muted);
}

.settings {
  display: grid;
  grid-template-columns: 1fr 200px;
  gap: var(--sp-4);
  padding: var(--sp-5);
  border: 1px solid var(--border);
  border-radius: 8px;
}

.settings__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.settings__field--wide,
.settings__actions {
  grid-column: 1 / -1;
}

.settings__actions {
  display: flex;
  justify-content: flex-end;
}

.add {
  display: grid;
  grid-template-columns: 1fr 160px auto;
  gap: var(--sp-2);
  margin: var(--sp-4) 0 var(--sp-2);
}

.members {
  margin: 0;
  padding: 0;
  list-style: none;
}

.member {
  display: grid;
  grid-template-columns: 32px minmax(0, 1fr) 140px 110px 30px;
  align-items: center;
  gap: var(--sp-3);
  padding: 10px 0;
  border-bottom: 1px solid var(--border-soft);
}

.member--blocked .member__text,
.member--blocked .avatar {
  opacity: .55;
}

.member__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.member__name {
  font-size: var(--text-ui);
  font-weight: 500;
  color: var(--fg);
}

.member__blocked {
  margin-left: 6px;
  font-size: var(--text-label);
  font-weight: 400;
  color: var(--st-failed);
}

.member__email {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: var(--text-xs);
  color: var(--fg-muted);
}

.member__role {
  justify-self: start;
}

.member__role-select {
  width: 100%;
}

.member__since {
  font-size: var(--text-xs);
  color: var(--fg-muted);
}

.confirm-text {
  margin: 0;
}
</style>
