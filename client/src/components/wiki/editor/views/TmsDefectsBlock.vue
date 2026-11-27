<template>
  <TmsBlock :icon="BugIcon" :title="title" :meta="data ? defectsLabel(defects.length) : null" :loading="loading" :error="error" :selected="selected"
            :empty="data && !defects.length ? (attrs.status === 'open' ? 'Открытых дефектов нет' : 'Дефектов нет') : null">
    <template v-if="data">
      <component :is="rowTag" v-for="defect in shown" :key="defect.number" class="tms-row" :to="defectRoute(defect.number)">
        <SeverityIcon :severity="defect.severity"/>
        <span class="tms-row__code">{{ defectCode(defect.number) }}</span>
        <span class="tms-row__title">{{ defect.title }}</span>
        <DefectStatusChip :status="defect.status"/>
      </component>
    </template>
    <template #footer>
      <button v-if="hiddenCount" class="tms-block__more" type="button" @click="expanded = true">Показать все {{ defects.length }}</button>
    </template>
  </TmsBlock>
</template>

<script>
import {markRaw} from "vue";
import {listDefectEmbeds} from "@/api/wiki";
import {defectCode, defectsLabel, isOpenDefect} from "@/utils/defects";
import DefectStatusChip from "@/components/defects/DefectStatusChip.vue";
import SeverityIcon from "@/components/defects/SeverityIcon.vue";
import TmsBlock from "@/components/wiki/editor/views/TmsBlock.vue";
import tmsView from "@/components/wiki/editor/views/tmsView";
import BugIcon from "@/components/Icons/BugIcon.vue";

const SHOWN = 5

/** Живой блок «Список дефектов по фильтру»: открытые или все, по всему проекту */
export default {
  name: 'TmsDefectsBlock',
  components: {TmsBlock, SeverityIcon, DefectStatusChip},
  mixins: [tmsView],

  data() {
    return { expanded: false, BugIcon: markRaw(BugIcon) }
  },

  computed: {
    title() {
      return this.attrs.status === 'open' ? 'Открытые дефекты' : 'Все дефекты'
    },

    defects() {
      return this.data?.defects ?? []
    },

    shown() {
      return this.expanded ? this.defects : this.defects.slice(0, SHOWN)
    },

    hiddenCount() {
      return this.defects.length - this.shown.length
    },
  },

  methods: {
    defectCode,
    defectsLabel,

    async fetchData() {
      const all = await listDefectEmbeds(this.projectKey)
      return { defects: this.attrs.status === 'open' ? all.filter(isOpenDefect) : all }
    },

    defectRoute(number) {
      return this.linkTo({ name: 'defect', params: { key: this.projectKey, number } })
    },
  },
}
</script>
