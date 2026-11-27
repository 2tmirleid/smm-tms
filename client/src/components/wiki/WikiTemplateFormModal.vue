<template>
  <BaseModal :title="title" :width="520" @close="$emit('close')">
    <form :id="formId" class="form" novalidate @submit.prevent="submit">
      <label class="form__field">
        <span class="field-label">Название шаблона</span>
        <input ref="name" v-model="name" class="field field-compact" maxlength="255" placeholder="Например, «Инструкция к стенду»">
      </label>
      <label class="form__field">
        <span class="field-label">Описание</span>
        <input v-model="description" class="field field-compact" maxlength="300" placeholder="Что в шаблоне — одной строкой">
      </label>
      <div class="form__field">
        <span class="field-label">Значок</span>
        <span class="icons" role="radiogroup" aria-label="Значок">
          <button
              v-for="key in TEMPLATE_ICONS"
              :key="key"
              class="icons__option"
              :class="{ 'icons__option--on': icon === key }"
              type="button"
              role="radio"
              :aria-checked="icon === key"
              @click="icon = key"
          >
            <WikiTemplateIcon :icon="key"/>
          </button>
        </span>
      </div>
      <p v-if="hint" class="form__hint">{{ hint }}</p>
    </form>

    <template #footer>
      <button class="btn" type="button" @click="$emit('close')">Отмена</button>
      <button class="btn-primary" type="submit" :form="formId" :disabled="busy || !name.trim()"><CheckSmallIcon/>{{ submitLabel }}</button>
    </template>
  </BaseModal>
</template>

<script>
import {TEMPLATE_ICONS} from "@/utils/wiki";
import BaseModal from "@/components/BaseModal.vue";
import WikiTemplateIcon from "@/components/wiki/WikiTemplateIcon.vue";
import CheckSmallIcon from "@/components/Icons/CheckSmallIcon.vue";

let seq = 0

/** Название, описание и значок шаблона — когда его делают из страницы и когда меняют */
export default {
  name: 'WikiTemplateFormModal',
  components: {BaseModal, WikiTemplateIcon, CheckSmallIcon},
  emits: ['submit', 'close'],

  props: {
    title: { type: String, required: true },
    submitLabel: { type: String, default: 'Сохранить' },
    /** { name, description, icon } — что уже заполнено */
    initial: { type: Object, default: () => ({}) },
    hint: { type: String, default: null },
    busy: { type: Boolean, default: false },
  },

  data() {
    return {
      name: this.initial.name ?? '',
      description: this.initial.description ?? '',
      icon: this.initial.icon ?? 'file',
      formId: `wiki-template-${++seq}`,
      TEMPLATE_ICONS,
    }
  },

  mounted() {
    this.$refs.name.focus()
  },

  methods: {
    submit() {
      if (!this.name.trim() || this.busy) return
      this.$emit('submit', { name: this.name.trim(), description: this.description.trim() || null, icon: this.icon })
    },
  },
}
</script>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.form__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form__hint {
  margin: 0;
  font-size: 12.5px;
  color: var(--fg-muted);
}

.icons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.icons__option {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  padding: 0;
  border: 1px solid var(--border-field);
  border-radius: 7px;
  background: var(--bg);
  color: var(--fg-secondary);
  cursor: pointer;
}

.icons__option:hover {
  background: var(--bg-muted);
}

.icons__option--on,
.icons__option--on:hover {
  border-color: var(--brand-fill);
  background: var(--brand-soft);
  box-shadow: 0 0 0 1px var(--brand-fill);
  color: var(--brand-fill);
}

.icons__option svg {
  width: 17px;
  height: 17px;
}
</style>
