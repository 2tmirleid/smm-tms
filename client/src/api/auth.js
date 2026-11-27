import { api, setAccessToken } from '@/api/http'

export async function login({ email, password, rememberMe }) {
    const { data } = await api.post('/auth/login', { email, password, rememberMe })
    setAccessToken(data.accessToken)
}

export async function logout() {
    await api.post('/auth/logout')
    setAccessToken(null)
}

export async function fetchCurrentUser() {
    const { data } = await api.get('/auth/me')
    return data
}
