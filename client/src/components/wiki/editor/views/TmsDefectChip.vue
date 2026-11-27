<template>
  <TmsChip :to="linkTo({ name: 'defect', params: { key: projectKey, number: attrs.number } })" :selected="selected">
    <SeverityIcon v-if="data" :severity="data.severity"/>
    <span class="tms-chip__code">{{ defectCode(attrs.number) }}</span>
    <DefectStatusChip v-if="data" :status="data.status"/>
    <span v-else-if="error" class="tms-chip__missing">не найден</span>
  </TmsChip>
</template>

<script>
import {getDefectEmbed} from "@/api/wiki";
import {defectCode} from "@/utils/defects";
import DefectStatusChip from "@/components/defects/DefectStatusChip.vue";
import SeverityIcon from "@/components/defects/SeverityIcon.vue";
import TmsChip from "@/components/wiki/editor/views/TmsChip.vue";
import tmsView from "@/components/wiki/editor/views/tmsView";

/** Дефект в строке текста: серьёзность, BUG-12 и статус */
export default {
  name: 'TmsDefectChip',
  components: {TmsChip, SeverityIcon, DefectStatusChip},
  mixins: [tmsView],

  methods: {
    defectCode,

    fetchData() {
      return getDefectEmbed(this.projectKey, this.attrs.number)
    },
  },
}
</script>

<style scoped>
.tms-chip__missing {
  font-size: 12px;
  color: var(--fg-muted);
}
</style>
