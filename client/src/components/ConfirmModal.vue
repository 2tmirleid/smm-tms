<template>
  <BaseModal :title="title" @close="$emit('close')">
    <div class="confirm-text">
      <slot/>
    </div>
    <template #footer>
      <button class="btn" type="button" @click="$emit('close')">Отмена</button>
      <button :class="danger ? 'btn-danger' : 'btn-primary'" type="button" :disabled="busy" @click="$emit('confirm')">
        {{ confirmLabel }}
      </button>
    </template>
  </BaseModal>
</template>

<script>
import BaseModal from "@/components/BaseModal.vue";

/** Подтверждение действия: текст — в слоте, по «confirm» родитель делает дело и сам закрывает окно */
export default {
  name: 'ConfirmModal',
  components: {BaseModal},
  emits: ['confirm', 'close'],

  props: {
    title: { type: String, required: true },
    confirmLabel: { type: String, required: true },
    danger: { type: Boolean, default: false },
    busy: { type: Boolean, default: false },
  },
}
</script>

<style scoped>
.confirm-text :slotted(p) {
  margin: 0;
}

.confirm-text :slotted(p + p) {
  margin-top: 8px;
}
</style>
