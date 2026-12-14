import { api } from '@/api/http'

const path = (key, kind) => `/projects/${key}/planning/${kind}`

export async function getPlanning(key, kind) {
    return (await api.get(path(key, kind))).data
}

export async function savePlanning(key, kind, revision, content) {
    return (await api.put(path(key, kind), { revision, content })).data
}
