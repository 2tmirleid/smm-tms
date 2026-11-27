<template>
  <BaseModal :title="isEdit ? 'Изменить пользователя' : 'Новый пользователь'" :width="560" @close="$emit('close')">
    <form id="user-form" class="form" novalidate @submit.prevent="onSubmit">
      <label class="form__field">
        <span class="field-label">Имя</span>
        <input v-model="form.name" class="field field-compact" autocomplete="off">
      </label>
      <label class="form__field">
        <span class="field-label">Фамилия</span>
        <input v-model="form.surname" class="field field-compact" autocomplete="off">
      </label>

      <label class="form__field">
        <span class="field-label">Почта</span>
        <input v-model="form.email" class="field field-compact" type="email" placeholder="name@company.ru" autocomplete="off">
      </label>
      <label class="form__field">
        <span class="field-label">Ник</span>
        <input v-model="form.username" class="field field-compact" placeholder="без @" autocomplete="off">
      </label>

      <label class="form__field">
        <span class="field-label">Должность</span>
        <input v-model="form.position" class="field field-compact" autocomplete="off">
      </label>
      <label class="form__field">
        <span class="field-label">Отдел</span>
        <input v-model="form.department" class="field field-compact" autocomplete="off">
      </label>

      <label class="form__field">
        <span class="field-label">Команда</span>
        <input v-model="form.team" class="field field-compact" autocomplete="off">
      </label>
      <label class="form__field">
        <span class="field-label">Роль в системе</span>
        <SelectField v-model="form.role" :options="roles" :disabled="isSelf" aria-label="Роль в системе"/>
      </label>

      <label class="form__field form__field--wide">
        <span class="field-label">{{ isEdit ? 'Новый пароль' : 'Пароль' }}</span>
        <span class="password">
          <input
              v-model="form.password"
              class="field field-compact"
              :type="isPasswordVisible ? 'text' : 'password'"
              :placeholder="isEdit ? 'Оставьте пустым, чтобы не менять' : ''"
              autocomplete="new-password"
          >
          <button
              class="password__reveal"
              type="button"
              :aria-label="isPasswordVisible ? 'Скрыть пароль' : 'Показать пароль'"
              @click="isPasswordVisible = !isPasswordVisible"
          >
            <EyeOffIcon v-if="isPasswordVisible"/>
            <EyeIcon v-else/>
          </button>
        </span>
        <span class="form__hint">8–16 символов: латиница, цифры, хотя бы одна заглавная буква и спецсимвол !@#$%^&*</span>
      </label>
    </form>

    <template #footer>
      <button class="btn" type="button" @click="$emit('close')">Отмена</button>
      <button class="btn-primary" type="submit" form="user-form" :disabled="isSaving">
        {{ isEdit ? 'Сохранить' : 'Создать' }}
      </button>
    </template>
  </BaseModal>
</template>

<script>
import {createUser, updateUser} from "@/api/users";
import {getErrorMessage} from "@/api/http";
import {SYSTEM_ROLES, TOAST} from "@/utils/consts";
import {isValidEmail, validatePassword} from "@/utils/validation";
import {optionsOf} from "@/utils/options";
import BaseModal from "@/components/BaseModal.vue";
import SelectField from "@/components/SelectField.vue";
import EyeIcon from "@/components/Icons/EyeIcon.vue";
import EyeOffIcon from "@/components/Icons/EyeOffIcon.vue";

const USERNAME_RE = /^[A-Za-z0-9_]{5,32}$/

export default {
  name: 'UserFormModal',
  components: {BaseModal, SelectField, EyeIcon, EyeOffIcon},
  emits: ['saved', 'close'],

  props: {
    /** null — создание нового пользователя */
    user: { type: Object, default: null },
    /** Админ редактирует сам себя: роль менять нельзя (это проверяет и сервер) */
    isSelf: { type: Boolean, default: false },
  },

  data() {
    const u = this.user ?? {}
    return {
      roles: optionsOf(SYSTEM_ROLES),
      isSaving: false,
      isPasswordVisible: false,
      form: {
        name: u.name ?? '',
        surname: u.surname ?? '',
        email: u.email ?? '',
        username: u.username ?? '',
        position: u.position ?? '',
        department: u.department ?? '',
        team: u.team ?? '',
        role: u.role ?? 'user',
        password: '',
      },
    }
  },

  computed: {
    isEdit() {
      return this.user !== null
    },
  },

  methods: {
    /** Те же правила, что на сервере; возвращает [описание, список] для тоста или null */
    validate() {
      const f = this.form
      const missing = []
      if (!f.name.trim()) missing.push('Имя')
      if (!f.surname.trim()) missing.push('Фамилия')
      if (!f.email.trim()) missing.push('Почта')
      if (!this.isEdit && !f.password) missing.push('Пароль')
      if (missing.length) return [TOAST.DESCRIPTIONS.UNFILLED_FIELDS, missing]

      if (!isValidEmail(f.email.trim())) return [TOAST.DESCRIPTIONS.INVALID_EMAIL]
      if (f.username.trim() && !USERNAME_RE.test(f.username.trim())) return [TOAST.DESCRIPTIONS.INVALID_USERNAME]
      if (f.password) {
        const failed = validatePassword(f.password)
        if (failed.length) return [TOAST.DESCRIPTIONS.AUTH.PASSWD_REQUIREMENTS, failed]
      }
      return null
    },

    payload() {
      const f = this.form
      // Пустое необязательное поле: при создании не отправляем, при изменении — очищаем
      const optional = (value) => value.trim() || (this.isEdit ? null : undefined)
      return {
        name: f.name.trim(),
        surname: f.surname.trim(),
        email: f.email.trim(),
        username: optional(f.username),
        position: optional(f.position),
        department: optional(f.department),
        team: optional(f.team),
        ...(this.isSelf ? {} : {role: f.role}),
        ...(f.password ? {password: f.password} : {}),
      }
    },

    async onSubmit() {
      const error = this.validate()
      if (error) {
        this.$toast.error(TOAST.TITLES.USERS.SAVE_ERROR, ...error)
        return
      }

      this.isSaving = true
      try {
        const saved = this.isEdit ? await updateUser(this.user.id, this.payload()) : await createUser(this.payload())
        this.$emit('saved', saved)
      } catch (err) {
        this.$toast.error(TOAST.TITLES.USERS.SAVE_ERROR, getErrorMessage(err))
      } finally {
        this.isSaving = false
      }
    },
  },
}
</script>

<style scoped>
.form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--sp-4) var(--sp-4);
}

.form__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.form__field--wide {
  grid-column: 1 / -1;
}

.form__hint {
  font-size: var(--text-label);
  color: var(--fg-muted);
}

.password {
  position: relative;
  display: block;
}

.password .field,
.password .field:focus {
  padding-right: 42px;
}

.password__reveal {
  position: absolute;
  top: 50%;
  right: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: var(--r-ctrl);
  background: none;
  color: var(--fg-icon);
  transform: translateY(-50%);
  cursor: pointer;
}

.password__reveal:hover {
  color: var(--fg);
}

.password__reveal svg {
  width: 17px;
  height: 17px;
}
</style>
