<template>
  <BaseModal title="Сменить лида проекта" :width="480" @close="$emit('close')">
    <form id="lead-form" class="form" novalidate @submit.prevent="onSubmit">
      <p class="form__text">
        Лид в проекте только один. Новый лид получит полный доступ к проекту.
        <template v-if="currentLead">
          Прежний лид — <b>{{ fullName(currentLead.user) }}</b> — останется в проекте с выбранной ниже ролью.
        </template>
      </p>

      <label class="form__field">
        <span class="field-label">Новый лид</span>
        <SelectField
            v-model="userId"
            :options="candidateOptions"
            placeholder="Выберите участника"
            empty-text="Некого — в проекте нет других активных участников"
            aria-label="Новый лид"
        />
        <span v-if="!candidates.length" class="form__hint">Сначала добавьте в проект участника, который станет лидом</span>
      </label>

      <label class="form__field">
        <span class="field-label">Роль прежнего лида</span>
        <SelectField v-model="previousLeadRole" :options="roleOptions" aria-label="Роль прежнего лида"/>
      </label>
    </form>

    <template #footer>
      <button class="btn" type="button" @click="$emit('close')">Отмена</button>
      <button class="btn-primary" type="submit" form="lead-form" :disabled="!userId || isSaving">Сменить лида</button>
    </template>
  </BaseModal>
</template>

<script>
import {transferLead} from "@/api/projects";
import {getErrorMessage} from "@/api/http";
import {MEMBER_ROLES, PROJECT_ROLE_HINTS, PROJECT_ROLES, TOAST} from "@/utils/consts";
import {fullName} from "@/utils/user";
import {optionsOf} from "@/utils/options";
import BaseModal from "@/components/BaseModal.vue";
import SelectField from "@/components/SelectField.vue";

export default {
  name: 'TransferLeadModal',
  components: {BaseModal, SelectField},
  emits: ['transferred', 'close'],

  props: {
    projectKey: { type: String, required: true },
    members: { type: Array, required: true },
  },

  data() {
    return {
      roleOptions: optionsOf(PROJECT_ROLES, MEMBER_ROLES, PROJECT_ROLE_HINTS),
      userId: null,
      previousLeadRole: 'aqa',
      isSaving: false,
    }
  },

  computed: {
    currentLead() {
      return this.members.find((member) => member.role === 'lead')
    },
    // Лидом может стать только активный участник проекта
    candidates() {
      return this.members.filter((member) => member.role !== 'lead' && member.user.active)
    },

    candidateOptions() {
      return this.candidates.map(({ user, role }) => ({ value: user.id, label: fullName(user), hint: PROJECT_ROLES[role], user }))
    },
  },

  methods: {
    fullName,

    async onSubmit() {
      this.isSaving = true
      try {
        const members = await transferLead(this.projectKey, this.userId, this.previousLeadRole)
        this.$emit('transferred', members)
      } catch (error) {
        this.$toast.error(TOAST.TITLES.PROJECTS.ACTION_ERROR, getErrorMessage(error))
      } finally {
        this.isSaving = false
      }
    },
  },
}
</script>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}

.form__text {
  margin: 0;
}

.form__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form__hint {
  font-size: var(--text-label);
  color: var(--fg-muted);
}
</style>
