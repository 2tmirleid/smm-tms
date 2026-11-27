<template>
  <div class="profile">
    <header class="profile__header">
      <div class="profile__avatar">
        <UserAvatar :user="user" :size="96"/>
        <AvatarUploadButton :upload="updateAvatar"/>
      </div>

      <div class="profile__summary">
        <h1 class="profile__name">{{ name }}</h1>
        <p v-if="occupation" class="profile__occupation">{{ occupation }}</p>

        <ul class="profile__meta">
          <li v-if="user.team">
            <UsersIcon/>
            Команда «{{ user.team }}»
          </li>
          <li>
            <CalendarIcon/>
            В команде с {{ since }}
          </li>
        </ul>
      </div>
    </header>

    <div class="profile__body">
      <nav class="profile-nav">
        <RouterLink :to="{ name: 'profile' }" class="profile-nav__item" exact-active-class="profile-nav__item--active">
          <UserIcon/>
          Профиль
        </RouterLink>
      </nav>

      <section class="profile__content">
        <h2 class="profile__section-title">Контакты</h2>

        <dl class="contacts">
          <div class="contacts__row">
            <dt class="contacts__label"><MailIcon/>Почта</dt>
            <dd class="contacts__value">{{ user.email }}</dd>
          </div>

          <div v-if="user.username" class="contacts__row">
            <dt class="contacts__label"><SendIcon/>Telegram</dt>
            <dd class="contacts__value">
              <a class="contacts__link" :href="`https://t.me/${user.username}`" target="_blank" rel="noopener">
                @{{ user.username }}
              </a>
            </dd>
          </div>
        </dl>

        <template v-if="myProjects.length">
          <h2 class="profile__section-title profile__section-title--spaced">Проекты и роли</h2>

          <ul class="memberships">
            <li v-for="project in myProjects" :key="project.id" class="membership">
              <ProjectTile :name="project.name" :color="project.color" :avatar-url="project.avatarUrl" :size="28"/>
              <span class="membership__text">
                <span class="membership__name">{{ project.name }}</span>
                <span class="membership__sub">{{ project.key }}</span>
              </span>
              <ProjectRoleChip :role="project.myRole" class="membership__role"/>
              <span class="membership__since">{{ sinceShort(project.myJoinedAt) }}</span>
            </li>
          </ul>
        </template>
      </section>
    </div>
  </div>
</template>

<script>
import {mapActions, mapState} from "pinia";
import {useAuthStore} from "@/stores/auth";
import {useProjectsStore} from "@/stores/projects";
import {fullName} from "@/utils/user";
import {monthYearGenitive, sinceShort} from "@/utils/date";
import UserAvatar from "@/components/UserAvatar.vue";
import AvatarUploadButton from "@/components/AvatarUploadButton.vue";
import ProjectTile from "@/components/projects/ProjectTile.vue";
import ProjectRoleChip from "@/components/projects/ProjectRoleChip.vue";
import UserIcon from "@/components/Icons/UserIcon.vue";
import UsersIcon from "@/components/Icons/UsersIcon.vue";
import CalendarIcon from "@/components/Icons/CalendarIcon.vue";
import MailIcon from "@/components/Icons/MailIcon.vue";
import SendIcon from "@/components/Icons/SendIcon.vue";

export default {
  name: 'ProfilePage',
  components: {UserAvatar, AvatarUploadButton, ProjectTile, ProjectRoleChip, UserIcon, UsersIcon, CalendarIcon, MailIcon, SendIcon},

  computed: {
    ...mapState(useAuthStore, ['user']),
    ...mapState(useProjectsStore, {myProjects: 'mine'}),

    name() {
      return fullName(this.user)
    },

    occupation() {
      return [this.user.position, this.user.department].filter(Boolean).join(' · ')
    },

    since() {
      return monthYearGenitive(this.user.createdAt)
    },
  },

  methods: {
    ...mapActions(useAuthStore, ['updateAvatar']),
    sinceShort,
  },
}
</script>

<style scoped>
.profile {
  flex: 1;
  display: flex;
  flex-direction: column;
}

/* ============ ШАПКА ПРОФИЛЯ ============ */
.profile__header {
  display: flex;
  align-items: center;
  gap: var(--sp-6);
  padding: 28px var(--sp-7) var(--sp-6);
  border-bottom: 1px solid var(--border);
}

.profile__avatar {
  position: relative;
  flex-shrink: 0;
  display: flex;
}

.profile__summary {
  min-width: 0;
}

.profile__name {
  margin: 0;
  font-size: var(--text-h1);
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -.015em;
}

.profile__occupation {
  margin: 6px 0 0;
  font-size: var(--text-body);
  line-height: var(--leading-ui);
  color: var(--fg-strong-2);
}

.profile__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-5);
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
  font-size: var(--text-xs);
  color: var(--fg-muted);
}

.profile__meta li {
  display: flex;
  align-items: center;
  gap: 6px;
}

.profile__meta svg {
  width: 14px;
  height: 14px;
  color: var(--fg-icon);
}

/* ============ ТЕЛО: МЕНЮ + КОНТЕНТ ============ */
.profile__body {
  flex: 1;
  display: grid;
  grid-template-columns: var(--w-subnav) minmax(0, 1fr);
}

.profile-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 22px var(--sp-4);
  border-right: 1px solid var(--border-soft);
}

.profile-nav__item {
  display: flex;
  align-items: center;
  gap: 10px;
  height: var(--h-row-tree);
  padding: 0 var(--sp-3);
  border-radius: var(--r-md);
  font-size: var(--text-ui);
  color: var(--fg-strong-2);
  text-decoration: none;
}

.profile-nav__item:hover {
  background: var(--bg-muted);
  color: var(--fg-strong-2);
}

.profile-nav__item svg {
  width: 16px;
  height: 16px;
  color: var(--fg-icon);
}

.profile-nav__item--active,
.profile-nav__item--active:hover {
  background: var(--brand-soft);
  color: var(--brand);
}

.profile-nav__item--active svg {
  color: var(--brand);
}

.profile__content {
  max-width: 563px;
  padding: 22px var(--sp-7);
}

.profile__section-title {
  margin: 0;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-soft);
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: var(--leading-ui);
}

/* ============ КОНТАКТЫ ============ */
.contacts {
  margin: 0;
}

.contacts__row {
  display: grid;
  grid-template-columns: 186px minmax(0, 1fr);
  align-items: center;
  min-height: 46px;
  border-bottom: 1px solid var(--border-soft);
}

.contacts__label {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: var(--text-sm);
  color: var(--fg-muted);
}

.contacts__label svg {
  width: 15px;
  height: 15px;
  color: var(--fg-icon);
}

.contacts__value {
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: var(--text-ui);
  color: var(--fg);
}

.contacts__link {
  color: var(--brand);
  text-decoration: none;
}

.contacts__link:hover {
  text-decoration: underline;
}

/* ============ ПРОЕКТЫ И РОЛИ ============ */
.profile__section-title--spaced {
  margin-top: var(--sp-7);
}

.memberships {
  margin: 0;
  padding: 0;
  list-style: none;
}

.membership {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) 145px 110px;
  align-items: center;
  gap: var(--sp-3);
  min-height: 54px;
  border-bottom: 1px solid var(--border-soft);
}

.membership__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.membership__name,
.membership__sub {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.membership__name {
  font-size: var(--text-ui);
  font-weight: 600;
  line-height: 1.3;
  color: var(--fg);
}

.membership__sub {
  font-size: 13px;
  line-height: 1.35;
  color: var(--fg-muted);
}

.membership__role {
  justify-self: start;
}

.membership__since {
  justify-self: end;
  font-size: var(--text-xs);
  color: var(--fg-muted);
}
</style>
