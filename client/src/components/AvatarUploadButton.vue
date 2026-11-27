<template>
  <button
      class="avatar-upload"
      :style="{ '--size': `${size}px` }"
      type="button"
      aria-label="Сменить аватар"
      title="Сменить аватар"
      :disabled="isUploading"
      @click="$refs.input.click()"
  >
    <CameraIcon/>
  </button>
  <input ref="input" type="file" :accept="types" hidden @change="onSelected">
</template>

<script>
import {getErrorMessage} from "@/api/http";
import {AVATAR, TOAST} from "@/utils/consts";
import CameraIcon from "@/components/Icons/CameraIcon.vue";

/**
 * Кнопка-камера в углу аватара пользователя или проекта: выбор файла, проверка тех же ограничений, что у сервера,
 * загрузка через upload(file) и уведомление об итоге. Родитель ставит её в обёртку с position: relative
 */
export default {
  name: 'AvatarUploadButton',
  components: {CameraIcon},
  emits: ['uploaded'],

  props: {
    /** async (file) => результат; он уходит в событие uploaded */
    upload: { type: Function, required: true },
    size: { type: Number, default: 32 },
  },

  data() {
    return { isUploading: false, types: AVATAR.TYPES.join(',') }
  },

  methods: {
    async onSelected(event) {
      const [file] = event.target.files
      event.target.value = '' // чтобы повторный выбор того же файла снова вызвал change
      if (!file) return

      if (!AVATAR.TYPES.includes(file.type)) {
        this.$toast.error(TOAST.TITLES.AVATAR.ERROR, TOAST.DESCRIPTIONS.AVATAR.FORMAT)
        return
      }
      if (file.size > AVATAR.MAX_SIZE) {
        this.$toast.error(TOAST.TITLES.AVATAR.ERROR, TOAST.DESCRIPTIONS.AVATAR.SIZE)
        return
      }

      this.isUploading = true
      try {
        this.$emit('uploaded', await this.upload(file))
        this.$toast.success(TOAST.TITLES.AVATAR.SUCCESS)
      } catch (error) {
        this.$toast.error(TOAST.TITLES.AVATAR.ERROR, getErrorMessage(error))
      } finally {
        this.isUploading = false
      }
    },
  },
}
</script>

<style scoped>
.avatar-upload {
  position: absolute;
  top: -4px;
  right: -4px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--size);
  height: var(--size);
  padding: 0;
  border: 1px solid var(--border-field);
  border-radius: var(--r-pill);
  background: var(--bg);
  color: var(--fg-secondary);
  cursor: pointer;
}

.avatar-upload:hover {
  background: var(--bg-muted);
  color: var(--fg);
}

.avatar-upload:disabled {
  opacity: .55;
  cursor: default;
}

.avatar-upload svg {
  width: calc(var(--size) * .47);
  height: calc(var(--size) * .47);
}
</style>
