import { mapActions, mapState } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { useProjectsStore } from '@/stores/projects'
import { getProject, listMembers } from '@/api/projects'
import { getErrorMessage } from '@/api/http'

/**
 * Страница раздела проекта (/projects/:key/…): проект из адреса становится текущим в переключателе,
 * а переключение проекта в сайдбаре открывает раздел projectSection другого проекта.
 * Грузит проект (права зависят от роли и архивности) и участников; свои данные страница грузит в loadSection(key).
 */
export default {
    props: {
        projectKey: { type: String, required: true },
    },

    data() {
        return { project: null, members: [], projectError: null }
    },

    computed: {
        ...mapState(useAuthStore, ['user']),
        ...mapState(useProjectsStore, { projects: 'items', currentKey: 'currentKey' }),
    },

    watch: {
        projectKey: {
            immediate: true,
            handler(key) {
                // Архивного проекта в переключателе нет — админ смотрит его, не делая текущим
                if (this.projects.some((project) => project.key === key)) this.selectProject(key)
                this.loadProject(key)
            },
        },

        currentKey(key) {
            if (key && key !== this.projectKey) this.$router.push({ name: this.$options.projectSection, params: { key } })
        },
    },

    methods: {
        ...mapActions(useProjectsStore, { selectProject: 'select' }),

        async loadProject(key) {
            this.projectError = null
            this.project = null
            try {
                const [project, members] = await Promise.all([getProject(key), listMembers(key), this.loadSection?.(key)])
                if (key !== this.projectKey) return
                this.project = project
                // «Участник» видит только вики: в остальных разделах его нельзя назначить владельцем, ревьюером, исполнителем
                this.members = this.$options.projectSection === 'wiki' ? members : members.filter((member) => member.role !== 'member')
            } catch (error) {
                // Сервер объясняет сам: «Проект не найден», «Тест-план не найден»…
                if (key === this.projectKey) this.projectError = getErrorMessage(error)
            }
        },
    },
}
