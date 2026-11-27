<template>
  <component :is="component"/>
</template>

<script>
import {markRaw} from "vue";
import BookIcon from "@/components/Icons/BookIcon.vue";
import BugIcon from "@/components/Icons/BugIcon.vue";
import ChecklistIcon from "@/components/Icons/ChecklistIcon.vue";
import FileIcon from "@/components/Icons/FileIcon.vue";
import RefreshIcon from "@/components/Icons/RefreshIcon.vue";
import ServerIcon from "@/components/Icons/ServerIcon.vue";
import TargetIcon from "@/components/Icons/TargetIcon.vue";
import UserIcon from "@/components/Icons/UserIcon.vue";

// Значки шаблонов (TEMPLATE_ICONS, api WikiTemplateIcon) — как в галерее макета N4
const ICONS = Object.freeze({
  file: markRaw(FileIcon),
  user: markRaw(UserIcon),
  server: markRaw(ServerIcon),
  target: markRaw(TargetIcon),
  refresh: markRaw(RefreshIcon),
  bug: markRaw(BugIcon),
  book: markRaw(BookIcon),
  checklist: markRaw(ChecklistIcon),
})

/** Значок шаблона вики по его ключу */
export default {
  name: 'WikiTemplateIcon',

  props: {
    icon: { type: String, default: 'file' },
  },

  computed: {
    component() {
      return ICONS[this.icon] ?? ICONS.file
    },
  },
}
</script>
