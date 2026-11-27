<template>
  <span class="stack" :title="names">
    <span v-for="user in shown" :key="user.id" class="stack__item">
      <UserAvatar :user="user" :size="size"/>
    </span>
    <span v-if="hidden" class="stack__item stack__more" :style="{ width: `${size}px`, height: `${size}px` }">+{{ hidden }}</span>
  </span>
</template>

<script>
import {fullName} from "@/utils/user";
import UserAvatar from "@/components/UserAvatar.vue";

/** Аватары внахлёст, как «Исполнители» в макете K1; лишние — «+N», все имена — в подсказке */
export default {
  name: 'AvatarStack',
  components: {UserAvatar},

  props: {
    users: { type: Array, required: true },
    max: { type: Number, default: 4 },
    size: { type: Number, default: 24 },
  },

  computed: {
    shown() {
      return this.users.slice(0, this.users.length > this.max ? this.max - 1 : this.max)
    },

    hidden() {
      return this.users.length - this.shown.length
    },

    names() {
      return this.users.map(fullName).join(', ')
    },
  },
}
</script>

<style scoped>
.stack {
  display: inline-flex;
}

.stack__item {
  display: flex;
  border-radius: var(--r-pill);
  box-shadow: 0 0 0 2px var(--bg);
}

.stack__item + .stack__item {
  margin-left: -3px;
}

.stack__more {
  align-items: center;
  justify-content: center;
  background: var(--bg-selected);
  font-size: 10px;
  font-weight: 500;
  color: var(--fg-secondary);
}
</style>
