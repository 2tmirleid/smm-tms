<template>
  <span class="chip chip-sm" :class="variant">{{ label }}</span>
</template>

<script>
import {PROJECT_ROLES} from "@/utils/consts";

// Как в макете I1: лид — индиговый, роли с правом правки — серые, только чтение — контурный; «Участник» видит одну вики
const VARIANTS = { lead: 'chip-brand', qa: 'chip-muted', aqa: 'chip-muted', analyst: '', member: '' }

export default {
  name: 'ProjectRoleChip',

  props: {
    role: { type: String, required: true },
  },

  computed: {
    label() {
      return PROJECT_ROLES[this.role]
    },
    variant() {
      return VARIANTS[this.role]
    },
  },
}
</script>
