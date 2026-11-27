<template>
  <div class="toasts" aria-live="polite">
    <TransitionGroup name="toast">
      <ToastNotification
          v-for="t in items"
          :key="t.id"
          :type="t.type"
          :title="t.title"
          :description="t.description"
          :args="t.args"
          @close="toaster.remove(t.id)"
      />
    </TransitionGroup>
  </div>
</template>

<script>
import ToastNotification from '@/components/Notifications/ToastNotification.vue'
import { toastState, toaster } from '@/shared/toaster'

export default {
  name: 'ToastContainer',
  components: { ToastNotification },
  data: () => ({ toaster }),
  computed: {
    items() { return toastState.items },
  },
}
</script>

<style scoped>
.toasts {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 100;
  display: flex;
  flex-direction: column;
  gap: 10px;
  pointer-events: none;
}
.toasts > * { pointer-events: auto; }

.toast-enter-active, .toast-leave-active { transition: opacity .18s ease, transform .18s ease; }
.toast-enter-from { opacity: 0; transform: translateY(8px); }
.toast-leave-to   { opacity: 0; transform: translateX(12px); }
.toast-move { transition: transform .18s ease; }
</style>