<template>
  <div
      class="resize-handle"
      :class="{ 'resize-handle--active': isDragging }"
      role="separator"
      aria-orientation="vertical"
      :aria-valuenow="Math.round(currentWidth())"
      :aria-valuemin="min"
      :aria-valuemax="maxWidth()"
      tabindex="0"
      title="Потяните, чтобы изменить ширину; двойной щелчок — ширина по умолчанию"
      @pointerdown="start"
      @keydown.left.prevent="nudge(-KEY_STEP)"
      @keydown.right.prevent="nudge(KEY_STEP)"
  ></div>
</template>

<script>
const KEY_STEP = 16
const DOUBLE_CLICK_MS = 400

/**
 * Ручка на правой границе панели: тянешь мышью — меняется ширина родителя. Сама ширину не хранит:
 * отдаёт её событием resize во время перетаскивания и resize-end по окончании (тогда её и запоминают)
 */
export default {
  name: 'ResizeHandle',
  emits: ['resize', 'resize-end', 'reset'],

  props: {
    min: { type: Number, required: true },
    max: { type: Number, required: true },
    /** Сколько места оставить справа от панели — max сжимается, если окно узкое */
    reserve: { type: Number, default: 0 },
  },

  data() {
    return { isDragging: false, KEY_STEP }
  },

  beforeUnmount() {
    this.stop()
  },

  methods: {
    currentWidth() {
      return this.$el?.parentElement?.getBoundingClientRect().width ?? this.min
    },

    maxWidth() {
      return Math.max(this.min, Math.min(this.max, window.innerWidth - this.reserve))
    },

    clamp(width) {
      return Math.round(Math.min(Math.max(width, this.min), this.maxWidth()))
    },

    start(event) {
      if (event.button !== 0) return
      // Без этого браузер начинает своё перетаскивание (строки дерева draggable) и отменяет наше.
      // Он же гасит dblclick, поэтому двойной щелчок ловим сами: нажатие вскоре после щелчка без перетаскивания
      event.preventDefault()
      if (event.timeStamp - (this.lastClickAt ?? -Infinity) < DOUBLE_CLICK_MS) {
        this.lastClickAt = null
        this.$emit('reset')
        return
      }

      const startX = event.clientX
      const startWidth = this.currentWidth()
      this.isDragging = true
      // Курсор и запрет выделения — на всю страницу, пока тянем: мышь может уйти с узкой ручки
      document.body.classList.add('is-resizing')

      let moved = false
      this.onMove = (move) => {
        moved = true
        this.$emit('resize', this.clamp(startWidth + move.clientX - startX))
      }
      // Просто щелчок без движения ширину не запоминает — иначе ширина по умолчанию стала бы «ручной»
      this.onUp = (up) => {
        this.stop()
        this.lastClickAt = moved ? null : up.timeStamp
        if (moved) this.$emit('resize-end', this.clamp(this.currentWidth()))
      }
      window.addEventListener('pointermove', this.onMove)
      window.addEventListener('pointerup', this.onUp)
      window.addEventListener('pointercancel', this.onUp)
    },

    stop() {
      if (!this.isDragging) return
      this.isDragging = false
      document.body.classList.remove('is-resizing')
      window.removeEventListener('pointermove', this.onMove)
      window.removeEventListener('pointerup', this.onUp)
      window.removeEventListener('pointercancel', this.onUp)
    },

    nudge(delta) {
      const width = this.clamp(this.currentWidth() + delta)
      this.$emit('resize', width)
      this.$emit('resize-end', width)
    },
  },
}
</script>

<style scoped>
/* Узкая полоса поверх правой границы родителя (у него position: relative); линия подсвечивается при наведении */
.resize-handle {
  position: absolute;
  top: 0;
  right: -4px;
  bottom: 0;
  z-index: 5;
  width: 8px;
  cursor: col-resize;
  touch-action: none;
}

.resize-handle::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 3px;
  width: 2px;
  background: transparent;
  transition: background .15s;
}

.resize-handle:hover::after,
.resize-handle:focus-visible::after,
.resize-handle--active::after {
  background: var(--brand-fill);
}

.resize-handle:focus-visible {
  outline: none;
}
</style>
