import { api } from '@/api/http'

export async function listProjects({ includeArchived = false } = {}) {
    const { data } = await api.get('/projects', { params: includeArchived ? { includeArchived: true } : {} })
    return data
}

export async function getProject(key) {
    const { data } = await api.get(`/projects/${key}`)
    return data
}

export async function createProject(project) {
    const { data } = await api.post('/projects', project)
    return data
}

export async function updateProject(key, changes) {
    const { data } = await api.patch(`/projects/${key}`, changes)
    return data
}

export async function uploadProjectAvatar(key, file) {
    const form = new FormData()
    form.append('avatar', file)
    const { data } = await api.put(`/projects/${key}/avatar`, form)
    return data
}

export async function setProjectArchived(key, archived) {
    const { data } = await api.post(`/projects/${key}/${archived ? 'archive' : 'unarchive'}`)
    return data
}

export async function listMembers(key) {
    const { data } = await api.get(`/projects/${key}/members`)
    return data
}

export async function listCandidates(key, search) {
    const { data } = await api.get(`/projects/${key}/candidates`, { params: search ? { search } : {} })
    return data
}

export async function addMember(key, userId, role) {
    const { data } = await api.post(`/projects/${key}/members`, { userId, role })
    return data
}

export async function updateMemberRole(key, userId, role) {
    const { data } = await api.patch(`/projects/${key}/members/${userId}`, { role })
    return data
}

export async function removeMember(key, userId) {
    await api.delete(`/projects/${key}/members/${userId}`)
}

export async function transferLead(key, userId, previousLeadRole) {
    const { data } = await api.put(`/projects/${key}/lead`, { userId, previousLeadRole })
    return data
}
