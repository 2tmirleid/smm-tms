import { defineStore } from 'pinia'
import * as authApi from '@/api/auth'
import { uploadAvatar } from '@/api/users'
import { useProjectsStore } from '@/stores/projects'

let restoring = null

export const useAuthStore = defineStore('auth', {
    state: () => ({
        user: null,
    }),

    getters: {
        isAuthenticated: (state) => state.user !== null,
    },

    actions: {
        // Один раз за загрузку страницы пробуем восстановить сессию по refresh-cookie
        restoreSession() {
            restoring ??= authApi.fetchCurrentUser()
                .then((user) => { this.user = user })
                .catch(() => { this.user = null })
            return restoring
        },

        async login(credentials) {
            await authApi.login(credentials)
            this.user = await authApi.fetchCurrentUser()
        },

        async logout() {
            await authApi.logout()
            this.user = null
            useProjectsStore().$reset()
        },

        async updateAvatar(file) {
            this.user = await uploadAvatar(file)
        },

        // Админ изменил собственную карточку в «Администрировании»
        replaceUser(user) {
            this.user = user
        },
    },
})
