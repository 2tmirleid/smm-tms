import { defineStore } from 'pinia'
import { getNotificationSummary, markNotificationsSeen } from '@/api/notifications'

const POLL_MS = 30_000

const EMPTY = Object.freeze({ unread: 0, mentions: 0, direct: 0, hasNew: false })

/**
 * Счётчики колокольчика. Сервер не шлёт события сам — сводку опрашиваем раз в 30 секунд, пока вкладка видна,
 * и сразу, когда к ней вернулись
 */
export const useNotificationsStore = defineStore('notifications', {
    state: () => ({ summary: { ...EMPTY }, timer: null }),

    actions: {
        async refresh() {
            try {
                this.summary = await getNotificationSummary()
            } catch {
                // Сеть пропала — покажем прежние счётчики, следующий опрос попробует снова
            }
        },

        start() {
            if (this.timer) return
            this.refresh()
            this.timer = setInterval(() => {
                if (document.visibilityState === 'visible') this.refresh()
            }, POLL_MS)
            document.addEventListener('visibilitychange', this.onVisible)
        },

        stop() {
            clearInterval(this.timer)
            this.timer = null
            document.removeEventListener('visibilitychange', this.onVisible)
            this.summary = { ...EMPTY }
        },

        onVisible() {
            if (document.visibilityState === 'visible') this.refresh()
        },

        /** Открыли список: красная точка гаснет, уведомления остаются непрочитанными */
        async seen() {
            this.summary.hasNew = false
            await markNotificationsSeen().catch(() => {})
        },
    },
})
