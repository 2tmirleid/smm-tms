<template>
  <Teleport to="body">
    <div class="modal-overlay" @mousedown.self="$emit('close')">
      <section
          class="modal"
          :class="{ 'modal--bare': bare }"
          role="dialog"
          aria-modal="true"
          :aria-label="title"
          :style="{ width: `${width}px`, height: height ? `${height}px` : null }"
      >
        <header class="modal__header">
          <h2 class="modal__title">{{ title }}</h2>
          <slot name="actions"/>
          <button class="modal__close" type="button" aria-label="Закрыть" @click="$emit('close')">
            <XIcon/>
          </button>
        </header>

        <div class="modal__body">
          <slot/>
        </div>

        <footer v-if="$slots.footer" class="modal__footer">
          <slot name="footer"/>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<script>
import XIcon from "@/components/Icons/XIcon.vue";

export default {
  name: 'BaseModal',
  components: {XIcon},
  emits: ['close'],

  props: {
    title: { type: String, required: true },
    width: { type: Number, default: 480 },
    /** Высота окна; по умолчанию — по содержимому */
    height: { type: Number, default: null },
    /** Тело без отступов и прокрутки, шапка — с линией снизу: раскладку внутри задаёт содержимое (галерея шаблонов N4) */
    bare: { type: Boolean, default: false },
  },

  mounted() {
    document.addEventListener('keydown', this.onKeydown)
  },

  beforeUnmount() {
    document.removeEventListener('keydown', this.onKeydown)
  },

  methods: {
    onKeydown(event) {
      if (event.key === 'Escape') this.$emit('close')
    },
  },
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--sp-6);
  background: rgba(26, 26, 28, .32);
}

.modal {
  display: flex;
  flex-direction: column;
  max-width: 100%;
  max-height: 100%;
  border-radius: 10px;
  background: var(--bg);
  box-shadow: 0 12px 40px rgba(26, 26, 28, .18);
}

.modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-4);
  padding: 18px var(--sp-6) 0;
}

.modal__title {
  flex: 1;
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -.01em;
}

.modal__close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  margin-right: -6px;
  padding: 0;
  border: 0;
  border-radius: var(--r-ctrl);
  background: none;
  color: var(--fg-icon);
  cursor: pointer;
}

.modal__close:hover {
  background: var(--bg-selected);
  color: var(--fg);
}

.modal__close svg {
  width: 18px;
  height: 18px;
}

.modal__body {
  overflow-y: auto;
  padding: var(--sp-5) var(--sp-6);
  font-size: var(--text-ui);
  line-height: var(--leading-ui);
  color: var(--fg-strong-2);
}

.modal--bare .modal__header {
  flex-shrink: 0;
  height: 64px;
  padding: 0 28px;
  border-bottom: 1px solid var(--border);
}

.modal--bare .modal__title {
  font-size: 19px;
}

.modal--bare .modal__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  padding: 0;
  overflow: hidden;
}

.modal__footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-2);
  padding: var(--sp-4) var(--sp-6) var(--sp-5);
  border-top: 1px solid var(--border-soft);
}
</style>
