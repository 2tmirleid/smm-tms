<template>
  <button
      class="watch"
      :class="{ 'watch--on': state?.watching }"
      type="button"
      :disabled="!state || isBusy"
      :aria-pressed="state?.watching ?? false"
      :title="title"
      @click="toggle"
  >
    <EyeIcon/>{{ state?.watching ? 'Отслеживаю' : 'Отслеживать' }}
  </button>
</template>

<script>
import {getErrorMessage} from "@/api/http";
import {getWatch, setWatch} from "@/api/notifications";
import {watchersLabel} from "@/utils/notifications";
import EyeIcon from "@/components/Icons/EyeIcon.vue";

/**
 * «Отслеживать» / «Отслеживаю» (макет N2): уведомления о комментариях, статусе и правках объекта.
 * kind — defects или wiki-pages; refId — номер дефекта, id страницы.
 * change — { watching, watchers }: сколько человек отслеживает
 */
export default {
  name: 'WatchButton',
  components: {EyeIcon},
  emits: ['change'],

  props: {
    projectKey: { type: String, required: true },
    kind: { type: String, required: true, validator: (value) => ['tasks', 'defects', 'wiki-pages'].includes(value) },
    refId: { type: Number, required: true },
  },

  data() {
    return { state: null, isBusy: false }
  },

  computed: {
    title() {
      if (!this.state) return ''
      const who = `Отслеживают ${watchersLabel(this.state.watchers)}`
      return this.state.watching ? `${who}. Нажмите, чтобы не получать уведомления` : `${who}. ${this.kind === 'tasks' ? 'Уведомления о комментариях' : 'Уведомления о комментариях и изменениях'}`
    },
  },

  watch: {
    refId: {
      immediate: true,
      handler() {
        this.load()
      },
    },
  },

  methods: {
    async load() {
      const ref = this.refId
      try {
        const state = await getWatch(this.projectKey, this.kind, ref)
        if (ref !== this.refId) return
        this.state = state
        this.$emit('change', state)
      } catch {
        this.state = null
      }
    },

    async toggle() {
      this.isBusy = true
      try {
        this.state = await setWatch(this.projectKey, this.kind, this.refId, !this.state.watching)
        this.$emit('change', this.state)
      } catch (error) {
        this.$toast.error('Не удалось изменить отслеживание', getErrorMessage(error))
      } finally {
        this.isBusy = false
      }
    },
  },
}
</script>

<style scoped>
.watch {
  flex-shrink: 0;
}

/* Значок — сам: стили кнопок родителя (head-btn, btn) до svg внутри компонента не доходят */
.watch svg {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
}

.watch--on {
  border-color: var(--notice-quote-line);
  background: var(--brand-soft);
  color: var(--brand-fill);
}

.watch--on:hover {
  background: var(--brand-soft);
  color: var(--brand);
}
</style>
