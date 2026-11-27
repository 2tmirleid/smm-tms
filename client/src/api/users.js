import { api } from '@/api/http'

export async function uploadAvatar(file) {
    const form = new FormData()
    form.append('avatar', file)
    const { data } = await api.put('/users/me/avatar', form)
    return data
}

export async function listUsers() {
    const { data } = await api.get('/users')
    return data
}

export async function createUser(user) {
    const { data } = await api.post('/users', user)
    return data
}

export async function updateUser(id, changes) {
    const { data } = await api.patch(`/users/${id}`, changes)
    return data
}

export async function blockUser(id) {
    const { data } = await api.post(`/users/${id}/block`)
    return data
}

export async function unblockUser(id) {
    const { data } = await api.post(`/users/${id}/unblock`)
    return data
}
