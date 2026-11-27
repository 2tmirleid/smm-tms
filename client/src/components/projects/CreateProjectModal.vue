<template>
  <BaseModal title="Новый проект" :width="560" @close="$emit('close')">
    <form id="project-form" class="form" novalidate @submit.prevent="onSubmit">
      <label class="form__field">
        <span class="field-label">Название</span>
        <input v-model="form.name" class="field field-compact" placeholder="Биллинг" autocomplete="off">
      </label>
      <label class="form__field">
        <span class="field-label">Ключ</span>
        <input
            class="field field-compact"
            :value="form.key"
            placeholder="BILL"
            maxlength="10"
            autocomplete="off"
            @input="form.key = $event.target.value.toUpperCase()"
        >
        <span class="form__hint">Префикс номеров: {{ form.key || 'BILL' }}-123. Потом не меняется</span>
      </label>

      <label class="form__field form__field--wide">
        <span class="field-label">Описание</span>
        <textarea v-model="form.description" class="field" rows="3"></textarea>
      </label>

      <div class="form__field form__field--wide">
        <span class="field-label">Цвет плашки</span>
        <div class="color-row">
          <ProjectTile :name="form.name || '?'" :color="form.color" :size="32"/>
          <ProjectColorPicker v-model="form.color"/>
        </div>
      </div>

      <label class="form__field form__field--wide">
        <span class="field-label">Лид проекта</span>
        <SelectField
            v-model="form.leadId"
            :options="leadOptions"
            placeholder="Выберите пользователя"
            empty-text="Нет активных пользователей"
            aria-label="Лид проекта"
        />
      </label>
    </form>

    <template #footer>
      <button class="btn" type="button" @click="$emit('close')">Отмена</button>
      <button class="btn-primary" type="submit" form="project-form" :disabled="isSaving">Создать</button>
    </template>
  </BaseModal>
</template>

<script>
import {createProject} from "@/api/projects";
import {listUsers} from "@/api/users";
import {getErrorMessage} from "@/api/http";
import {TOAST} from "@/utils/consts";
import {fullName} from "@/utils/user";
import BaseModal from "@/components/BaseModal.vue";
import ProjectTile from "@/components/projects/ProjectTile.vue";
import ProjectColorPicker from "@/components/projects/ProjectColorPicker.vue";
import SelectField from "@/components/SelectField.vue";

const KEY_RE = /^[A-Z][A-Z0-9]{1,9}$/

export default {
  name: 'CreateProjectModal',
  components: {BaseModal, ProjectTile, ProjectColorPicker, SelectField},
  emits: ['created', 'close'],

  data() {
    return {
      candidates: [],
      isSaving: false,
      form: { name: '', key: '', description: '', color: 'indigo', leadId: null },
    }
  },

  computed: {
    leadOptions() {
      return this.candidates.map((person) => ({ value: person.id, label: fullName(person), hint: person.email, user: person }))
    },
  },

  async created() {
    try {
      this.candidates = (await listUsers()).filter((person) => person.active)
    } catch (error) {
      this.$toast.error(TOAST.TITLES.USERS.LOAD_ERROR, getErrorMessage(error))
    }
  },

  methods: {
    validate() {
      const f = this.form
      const missing = []
      if (!f.name.trim()) missing.push('Название')
      if (!f.key) missing.push('Ключ')
      if (!f.leadId) missing.push('Лид проекта')
      if (missing.length) return [TOAST.DESCRIPTIONS.UNFILLED_FIELDS, missing]
      if (!KEY_RE.test(f.key)) return [TOAST.DESCRIPTIONS.INVALID_PROJECT_KEY]
      return null
    },

    async onSubmit() {
      const error = this.validate()
      if (error) {
        this.$toast.error(TOAST.TITLES.PROJECTS.SAVE_ERROR, ...error)
        return
      }

      this.isSaving = true
      try {
        const f = this.form
        const project = await createProject({
          name: f.name.trim(),
          key: f.key,
          description: f.description.trim() || undefined,
          color: f.color,
          leadId: f.leadId,
        })
        this.$emit('created', project)
      } catch (err) {
        this.$toast.error(TOAST.TITLES.PROJECTS.SAVE_ERROR, getErrorMessage(err))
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
  gap: var(--sp-4);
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

.color-row {
  display: flex;
  align-items: center;
  gap: var(--sp-4);
}
</style>
