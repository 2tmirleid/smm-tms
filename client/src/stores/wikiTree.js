import { defineStore } from 'pinia'
import * as wikiApi from '@/api/wiki'

// Поля строки дерева — то же, что отдаёт GET /wiki/pages; из открытой страницы берём только их
const SUMMARY_FIELDS = [
    'id', 'sectionId', 'title', 'position', 'status', 'excerpt', 'owner', 'editedBy', 'editedAt', 'version', 'pinnedAt',
    'reviewDueAt', 'outdatedReason',
]
const toSummary = (page) => Object.fromEntries(SUMMARY_FIELDS.map((field) => [field, page[field]]))

/**
 * Дерево вики текущего проекта: разделы и страницы без текста. Его же показывает главная вики.
 * После изменений структуры дерево перечитывается целиком — это пара лёгких запросов
 */
export const useWikiTreeStore = defineStore('wikiTree', {
    state: () => ({
        projectKey: null,
        sections: [],
        pages: [],
        /** Шаблоны без текста — для «Создать по шаблону» и галереи «Новая страница» */
        templates: [],
        loaded: false,
    }),

    actions: {
        async load(projectKey) {
            if (projectKey !== this.projectKey) {
                this.$reset()
                this.projectKey = projectKey
            }
            const [sections, pages, templates] = await Promise.all([
                wikiApi.listWikiSections(projectKey),
                wikiApi.listWikiPages(projectKey),
                wikiApi.listWikiTemplates(projectKey),
            ])
            // Пока грузили, пользователь мог переключить проект
            if (projectKey !== this.projectKey) return
            this.sections = sections
            this.pages = pages
            this.templates = templates
            this.loaded = true
        },

        reload() {
            return this.load(this.projectKey)
        },

        /** Страницу создали или изменили — обновляем её строку без перечитывания дерева */
        upsertPage(page) {
            const summary = toSummary(page)
            const index = this.pages.findIndex((existing) => existing.id === summary.id)
            if (index === -1) this.pages.push(summary)
            else this.pages.splice(index, 1, summary)
        },

        async reloadTemplates() {
            this.templates = await wikiApi.listWikiTemplates(this.projectKey)
        },

        removePage(id) {
            this.pages = this.pages.filter((page) => page.id !== id)
        },

        async createSection(name, parentId) {
            const section = await wikiApi.createWikiSection(this.projectKey, name, parentId)
            await this.reload()
            return section
        },

        async renameSection(id, name) {
            await wikiApi.renameWikiSection(this.projectKey, id, name)
            await this.reload()
        },

        async deleteSection(id) {
            await wikiApi.deleteWikiSection(this.projectKey, id)
            await this.reload()
        },

        async moveSection(id, parentId, position) {
            await wikiApi.moveWikiSection(this.projectKey, id, parentId, position)
            await this.reload()
        },

        async movePage(id, sectionId, position) {
            await wikiApi.moveWikiPage(this.projectKey, id, sectionId, position)
            await this.reload()
        },
    },
})
