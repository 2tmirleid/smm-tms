<template>
  <span class="avatar" :style="{ '--size': `${size}px` }">
    <img v-if="user.avatarUrl" class="avatar__img" :src="src" alt="">
    <template v-else>{{ letters }}</template>
  </span>
</template>

<script>
import {initials} from "@/utils/user";
import {assetUrl} from "@/api/http";

export default {
  name: 'UserAvatar',

  props: {
    user: { type: Object, required: true },
    size: { type: Number, default: 28 },
  },

  computed: {
    letters() {
      return initials(this.user)
    },
    src() {
      return assetUrl(this.user.avatarUrl)
    },
  },
}
</script>

<style scoped>
.avatar {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  width: var(--size);
  height: var(--size);
  border-radius: var(--r-pill);
  background: var(--avatar-bg);
  color: var(--avatar-fg);
  font-size: max(11px, calc(var(--size) * .33));
  font-weight: 600;
  letter-spacing: .02em;
  user-select: none;
}

.avatar__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
