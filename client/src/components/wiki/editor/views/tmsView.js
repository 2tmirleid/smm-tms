import { nodeViewProps } from '@tiptap/vue-3'
import { getErrorMessage } from '@/api/http'

/**
 * Общее у элементов TMS в тексте вики: данные загружаются при показе (fetchData компонента), подпись label
 * остаётся на случай, если объект удалили. wikiContext даёт страница: projectKey и ссылки на вложения
 */
export default {
    props: nodeViewProps,
    inject: ['wikiContext'],

    data() {
        return { data: null, loading: true, error: null }
    },

    computed: {
        attrs() {
            return this.node.attrs
        },

        projectKey() {
            return this.wikiContext.projectKey
        },

        /** Строка списка в блоке: ссылка или, если раздел закрыт, просто строка */
        rowTag() {
            return this.wikiContext.canOpenTms ? 'RouterLink' : 'div'
        },
    },

    watch: {
        attrs: {
            immediate: true,
            handler() {
                this.reload()
            },
        },
    },

    methods: {
        /** Ссылка на объект TMS; null — раздел закрыт («Участник»), элемент показывается без ссылки */
        linkTo(route) {
            return this.wikiContext.canOpenTms ? route : null
        },

        async reload() {
            this.loading = true
            this.error = null
            try {
                this.data = await this.fetchData()
            } catch (error) {
                this.error = error.response?.status === 404 ? `Не найдено${this.attrs.label ? `: ${this.attrs.label}` : ''} — возможно, удалили` : getErrorMessage(error)
            } finally {
                this.loading = false
            }
        },
    },
}
