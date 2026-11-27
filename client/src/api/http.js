import axios from 'axios'

let accessToken = null
let refreshing = null

export const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true, // refresh-токен лежит в httpOnly-cookie
})

export function setAccessToken(token) {
    accessToken = token
}

// Файлы (аватары) отдаёт сервер API, но не под /api/v1, а от корня: /upload/...
export function assetUrl(path) {
    return new URL(path, new URL(import.meta.env.VITE_API_URL, location.origin)).href
}

/** Скачивает файл с API (нужен access-токен, поэтому не обычной ссылкой) и сохраняет под именем fileName */
export async function downloadFile(url, fileName) {
    let response
    try {
        response = await api.get(url, { responseType: 'blob' })
    } catch (error) {
        // Ошибка тоже приходит Blob'ом — превращаем обратно в JSON, чтобы getErrorMessage прочитал текст
        if (error.response?.data instanceof Blob) {
            error.response.data = await error.response.data.text().then(JSON.parse).catch(() => ({}))
        }
        throw error
    }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(response.data)
    link.download = fileName
    link.click()
    URL.revokeObjectURL(link.href)
}

export function getErrorMessage(error) {
    if (!axios.isAxiosError(error)) {
        console.error(error)
        return 'Что-то пошло не так, попробуйте ещё раз'
    }
    if (!error.response) return 'Сервер недоступен, попробуйте позже'

    const message = error.response.data?.message
    return Array.isArray(message) ? message.join('; ') : message ?? 'Ошибка сервера'
}

api.interceptors.request.use((config) => {
    if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
    return config
})

// Access-токен истёк (или пропал после перезагрузки) — обновляем по cookie и повторяем запрос
api.interceptors.response.use(null, async (error) => {
    const { config, response } = error
    const isAuthRequest = ['/auth/login', '/auth/refresh'].includes(config.url)
    if (response?.status !== 401 || isAuthRequest || config._retry) throw error

    config._retry = true
    refreshing ??= api.post('/auth/refresh').finally(() => { refreshing = null })
    const { data } = await refreshing
    setAccessToken(data.accessToken)
    return api(config)
})
