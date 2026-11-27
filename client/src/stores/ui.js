import { defineStore } from 'pinia'
import { readStored, writeStored } from '@/utils/storage'

const NAV_KEY = 'tms:nav-collapsed'

/** Настройки интерфейса, которые помнит браузер: свёрнут ли главный сайдбар */
export const useUiStore = defineStore('ui', {
    state: () => ({ navCollapsed: readStored(NAV_KEY, false) }),

    actions: {
        toggleNav() {
            this.navCollapsed = !this.navCollapsed
            writeStored(NAV_KEY, this.navCollapsed)
        },
    },
})
