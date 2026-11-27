import {readStored, removeStored, writeStored} from "@/utils/storage";
import ResizeHandle from "@/components/ResizeHandle.vue";

/**
 * Левая панель, ширину которой тянут за правую границу (ResizeHandle). Ширина запоминается в браузере под storageKey;
 * null — ширина по умолчанию из CSS. В шаблоне: :style="panelStyle" на панели (у неё position: relative) и
 *   <ResizeHandle v-bind="panelLimits" @resize="panelWidth = $event" @resize-end="savePanelWidth" @reset="resetPanelWidth"/>
 * min — уже не помещается содержимое; reserve — сколько оставить на меню слева и область справа
 */
export default (storageKey, {min, max, reserve}) => ({
    components: {ResizeHandle},

    data() {
        return {
            panelWidth: readStored(storageKey, null),
            panelLimits: {min, max, reserve},
        }
    },

    computed: {
        // Сохранённая ширина в пределах того, что помещается в текущее окно
        panelStyle() {
            if (!this.panelWidth) return null
            return { width: `clamp(${min}px, ${this.panelWidth}px, calc(100vw - ${reserve}px))` }
        },
    },

    methods: {
        savePanelWidth(width) {
            this.panelWidth = width
            writeStored(storageKey, width)
        },

        resetPanelWidth() {
            this.panelWidth = null
            removeStored(storageKey)
        },
    },
})
