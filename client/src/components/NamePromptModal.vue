<template>
  <BaseModal :title="title" :width="420" @close="$emit('close')">
    <form :id="formId" class="prompt" @submit.prevent="submit">
      <label class="field-label" :for="`${formId}-input`">{{ label }}</label>
      <input
          :id="`${formId}-input`"
          ref="input"
          v-model="name"
          class="field field-compact"
          :maxlength="maxlength"
          autocomplete="off"
      >
    </form>
    <template #footer>
      <button class="btn" type="button" @click="$emit('close')">Отмена</button>
      <button class="btn-primary" type="submit" :form="formId" :disabled="busy || !name.trim()">{{ submitLabel }}</button>
    </template>
  </BaseModal>
</template>

<script>
import BaseModal from "@/components/BaseModal.vue";

let seq = 0

/** Окно с одним полем: название папки, сохранённого фильтра и т. п. */
export default {
  name: 'NamePromptModal',
  components: {BaseModal},
  emits: ['submit', 'close'],

  props: {
    title: { type: String, required: true },
    label: { type: String, default: 'Название' },
    initial: { type: String, default: '' },
    submitLabel: { type: String, default: 'Сохранить' },
    maxlength: { type: Number, default: 255 },
    busy: { type: Boolean, default: false },
  },

  data() {
    return { name: this.initial, formId: `prompt-${++seq}` }
  },

  mounted() {
    this.$refs.input.focus()
    this.$refs.input.select()
  },

  methods: {
    submit() {
      if (this.name.trim()) this.$emit('submit', this.name.trim())
    },
  },
}
</script>

<style scoped>
.prompt {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
</style>
