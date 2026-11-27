<template>
  <section class="users">
    <div class="toolbar">
      <label class="search">
        <SearchIcon/>
        <input v-model="search" class="field field-compact search__input" type="search" placeholder="Поиск по имени, почте или нику">
      </label>

      <button class="btn-primary" type="button" @click="editing = 'new'">
        <PlusIcon/>
        Добавить пользователя
      </button>
    </div>

    <div class="table" role="table" aria-label="Пользователи">
      <div class="row row-head table__row" role="row">
        <span role="columnheader">Пользователь</span>
        <span role="columnheader">Ник</span>
        <span role="columnheader">Должность</span>
        <span role="columnheader">Роль</span>
        <span role="columnheader">Статус</span>
        <span role="columnheader"></span>
      </div>

      <div
          v-for="person in filtered"
          :key="person.id"
          class="row table__row"
          :class="{ 'table__row--blocked': !person.active }"
          role="row"
      >
        <div class="person">
          <UserAvatar :user="person" :size="32"/>
          <div class="person__text">
            <span class="person__name">{{ fullName(person) }}</span>
            <span class="person__email">{{ person.email }}</span>
          </div>
        </div>

        <span class="cell-muted">{{ person.username ? `@${person.username}` : '—' }}</span>
        <span class="cell-occupation">{{ occupation(person) || '—' }}</span>

        <span>
          <span class="chip chip-sm" :class="person.role === 'admin' ? 'chip-brand' : 'chip-muted'">
            {{ roles[person.role] }}
          </span>
        </span>

        <span class="status">
          <span class="dot" :class="person.active ? 'dot-passed' : 'dot-failed'"></span>
          {{ person.active ? 'Активен' : 'Заблокирован' }}
        </span>

        <div class="actions">
          <button class="icon-btn" type="button" title="Изменить" @click="editing = person">
            <PencilIcon/>
          </button>
          <button
              v-if="person.active"
              class="icon-btn"
              type="button"
              :title="person.id === user.id ? 'Себя заблокировать нельзя' : 'Заблокировать'"
              :disabled="person.id === user.id"
              @click="blocking = person"
          >
            <LockIcon/>
          </button>
          <button v-else class="icon-btn" type="button" title="Разблокировать" @click="unblock(person)">
            <UnlockIcon/>
          </button>
        </div>
      </div>

      <p v-if="isLoaded && !filtered.length" class="empty">
        {{ search ? 'Никого не нашли' : 'Пользователей пока нет' }}
      </p>
    </div>

    <UserFormModal
        v-if="editing"
        :user="editing === 'new' ? null : editing"
        :is-self="editing !== 'new' && editing.id === user.id"
        @saved="onSaved"
        @close="editing = null"
    />

    <BaseModal v-if="blocking" title="Заблокировать пользователя?" @close="blocking = null">
      <p class="confirm-text">
        <b>{{ fullName(blocking) }}</b> не сможет войти в систему, открытые сессии сразу завершатся.
        Участие в проектах сохранится — после разблокировки доступ вернётся.
      </p>
      <template #footer>
        <button class="btn" type="button" @click="blocking = null">Отмена</button>
        <button class="btn-danger" type="button" :disabled="isBusy" @click="block">Заблокировать</button>
      </template>
    </BaseModal>
  </section>
</template>

<script>
import {mapActions, mapState} from "pinia";
import {useAuthStore} from "@/stores/auth";
import {blockUser, listUsers, unblockUser} from "@/api/users";
import {getErrorMessage} from "@/api/http";
import {SYSTEM_ROLES, TOAST} from "@/utils/consts";
import {fullName} from "@/utils/user";
import BaseModal from "@/components/BaseModal.vue";
import UserAvatar from "@/components/UserAvatar.vue";
import UserFormModal from "@/components/admin/UserFormModal.vue";
import SearchIcon from "@/components/Icons/SearchIcon.vue";
import PlusIcon from "@/components/Icons/PlusIcon.vue";
import PencilIcon from "@/components/Icons/PencilIcon.vue";
import LockIcon from "@/components/Icons/LockIcon.vue";
import UnlockIcon from "@/components/Icons/UnlockIcon.vue";

export default {
  name: 'AdminUsersTab',
  components: {BaseModal, UserAvatar, UserFormModal, SearchIcon, PlusIcon, PencilIcon, LockIcon, UnlockIcon},

  data() {
    return {
      roles: SYSTEM_ROLES,
      users: [],
      isLoaded: false,
      isBusy: false,
      search: '',
      /** null | 'new' | пользователь */
      editing: null,
      blocking: null,
    }
  },

  computed: {
    ...mapState(useAuthStore, ['user']),

    filtered() {
      const query = this.search.trim().toLowerCase()
      if (!query) return this.users
      return this.users.filter((person) =>
          [person.name, person.surname, person.email, person.username].some((value) => value?.toLowerCase().includes(query)))
    },
  },

  created() {
    this.load()
  },

  methods: {
    ...mapActions(useAuthStore, ['replaceUser']),
    fullName,

    occupation(person) {
      return [person.position, person.department].filter(Boolean).join(' · ')
    },

    async load() {
      try {
        this.users = await listUsers()
        this.isLoaded = true
      } catch (error) {
        this.$toast.error(TOAST.TITLES.USERS.LOAD_ERROR, getErrorMessage(error))
      }
    },

    replace(updated) {
      this.users = this.users.map((person) => (person.id === updated.id ? updated : person))
    },

    async onSaved(saved) {
      const isNew = this.editing === 'new'
      this.editing = null
      this.$toast.success(isNew ? TOAST.TITLES.USERS.CREATED : TOAST.TITLES.USERS.SAVED)
      if (saved.id === this.user.id) this.replaceUser(saved)
      await this.load()
    },

    async block() {
      this.isBusy = true
      try {
        this.replace(await blockUser(this.blocking.id))
        this.blocking = null
        this.$toast.success(TOAST.TITLES.USERS.BLOCKED)
      } catch (error) {
        this.$toast.error(TOAST.TITLES.USERS.ACTION_ERROR, getErrorMessage(error))
      } finally {
        this.isBusy = false
      }
    },

    async unblock(person) {
      try {
        this.replace(await unblockUser(person.id))
        this.$toast.success(TOAST.TITLES.USERS.UNBLOCKED)
      } catch (error) {
        this.$toast.error(TOAST.TITLES.USERS.ACTION_ERROR, getErrorMessage(error))
      }
    },
  },
}
</script>

<style scoped>
.users {
  padding: var(--sp-6) var(--sp-7) var(--sp-8);
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-4);
  margin-bottom: var(--sp-4);
}

.search {
  position: relative;
  flex: 0 1 360px;
}

.search svg {
  position: absolute;
  top: 50%;
  left: 12px;
  width: 15px;
  height: 15px;
  color: var(--fg-icon);
  transform: translateY(-50%);
}

.search__input,
.search__input:focus {
  padding-left: 36px;
}

.table__row {
  grid-template-columns: minmax(220px, 2.2fr) minmax(110px, 1fr) minmax(160px, 1.8fr) 140px 140px 72px;
  padding: 11px 8px;
}

.table__row:not(.row-head) {
  font-size: var(--text-ui);
}

.table__row--blocked .person,
.table__row--blocked .cell-muted,
.table__row--blocked .cell-occupation {
  opacity: .55;
}

.person {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  min-width: 0;
}

.person__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.person__name,
.person__email,
.cell-occupation {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.person__name {
  font-weight: 500;
  color: var(--fg);
}

.person__email {
  font-size: var(--text-xs);
  color: var(--fg-muted);
}

.cell-muted {
  color: var(--fg-muted);
}

.cell-occupation {
  color: var(--fg-strong-2);
}

.status {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--fg-strong-2);
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 2px;
}

.empty {
  margin: 0;
  padding: var(--sp-6) 8px;
  border-top: 1px solid var(--border-soft);
  color: var(--fg-muted);
}

.confirm-text {
  margin: 0;
}
</style>
