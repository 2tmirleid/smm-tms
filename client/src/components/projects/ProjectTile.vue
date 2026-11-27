<template>
  <span class="tile" :style="{ '--size': `${size}px`, background: `var(--project-${color})` }" aria-hidden="true">
    <img v-if="avatarUrl" class="tile__img" :src="src" alt="">
    <template v-else>{{ letter }}</template>
  </span>
</template>

<script>
import {assetUrl} from "@/api/http";

/** Аватар проекта: загруженная картинка, а без неё — первая буква названия на цвете проекта */
export default {
  name: 'ProjectTile',

  props: {
    name: { type: String, required: true },
    color: { type: String, default: 'indigo' },
    avatarUrl: { type: String, default: null },
    size: { type: Number, default: 28 },
  },

  computed: {
    letter() {
      return this.name.trim()[0]?.toUpperCase() ?? ''
    },
    src() {
      return assetUrl(this.avatarUrl)
    },
  },
}
</script>

<style scoped>
.tile {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  width: var(--size);
  height: var(--size);
  border-radius: calc(var(--size) * .22);
  color: #FFFFFF;
  font-size: calc(var(--size) * .46);
  font-weight: 600;
  user-select: none;
}

.tile__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
