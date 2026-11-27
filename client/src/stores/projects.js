import { defineStore } from 'pinia'
import { listProjects } from '@/api/projects'
import { useAuthStore } from '@/stores/auth'
import { readStored, writeStored } from '@/utils/storage'

// Текущий проект запоминается между входами — отдельно для каждого пользователя
const storageKey = () => `tms:current-project:${useAuthStore().user?.id}`

// Проекты, видимые текущему пользователю (без архивных)
export const useProjectsStore = defineStore('projects', {
    state: () => ({
        items: [],
        loaded: false,
        currentKey: null,
    }),

    getters: {
        led: (state) => state.items.filter((project) => project.myRole === 'lead'),

        // Проекты, где пользователь участник, — по дате вступления, как в блоке «Проекты и роли»
        mine: (state) => state.items
            .filter((project) => project.myRole)
            .sort((a, b) => new Date(a.myJoinedAt) - new Date(b.myJoinedAt)),

        current: (state) => state.items.find((project) => project.key === state.currentKey) ?? state.items[0] ?? null,
    },

    actions: {
        async load() {
            this.items = await listProjects()
            this.loaded = true
            this.currentKey ??= readStored(storageKey())
        },

        select(key) {
            this.currentKey = key
            writeStored(storageKey(), key)
        },

        // Счётчики в переключателе и сайдбаре: разделы знают точное число раньше, чем список проектов
        setScenariosCount(key, count) {
            const project = this.items.find((item) => item.key === key)
            if (project) project.scenariosCount = count
        },

        setPlansCount(key, count) {
            const project = this.items.find((item) => item.key === key)
            if (project) project.plansCount = count
        },

        setActiveRunsCount(key, count) {
            const project = this.items.find((item) => item.key === key)
            if (project) project.activeRunsCount = count
        },

        setOpenDefectsCount(key, count) {
            const project = this.items.find((item) => item.key === key)
            if (project) project.openDefectsCount = count
        },

        /** Прогон запустили (+1) или завершили, прервали, удалили идущий (−1) */
        adjustActiveRunsCount(key, delta) {
            const project = this.items.find((item) => item.key === key)
            if (project) project.activeRunsCount = Math.max(0, project.activeRunsCount + delta)
        },
    },
})
