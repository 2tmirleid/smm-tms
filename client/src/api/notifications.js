import { api } from '@/api/http'

/** Свои уведомления: filter — unread | all | mentions | direct, before — id последнего полученного */
export async function listNotifications(filter, before = null, limit = 30) {
    const { data } = await api.get('/notifications', { params: { filter, before: before ?? undefined, limit } })
    return data
}

/** { unread, mentions, direct, hasNew } — для колокольчика */
export async function getNotificationSummary() {
    const { data } = await api.get('/notifications/summary')
    return data
}

export const markNotificationsSeen = () => api.post('/notifications/seen')

export const markNotificationRead = (id) => api.post(`/notifications/${id}/read`)

export const markAllNotificationsRead = () => api.post('/notifications/read')

export const unwatchNotification = (id) => api.post(`/notifications/${id}/unwatch`)

// Отслеживание: kind — scenarios (ref — номер), defects (номер), wiki-pages (id страницы)
const watchPath = (key, kind, ref) => `/projects/${key}/watches/${kind}/${ref}`

export async function getWatch(key, kind, ref) {
    const { data } = await api.get(watchPath(key, kind, ref))
    return data
}

/** Кто отслеживает: [{ id, name, surname, avatarUrl, … }] */
export async function listWatchers(key, kind, ref) {
    const { data } = await api.get(`${watchPath(key, kind, ref)}/watchers`)
    return data
}

export async function setWatch(key, kind, ref, watching) {
    const { data } = await api.put(watchPath(key, kind, ref), { watching })
    return data
}
