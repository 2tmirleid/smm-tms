import { api } from '@/api/http'

const projectTasks = (key) => `/projects/${key}/tasks`

export const listTasks = async (key) => (await api.get(projectTasks(key))).data
export const createTask = async (key, fields) => (await api.post(projectTasks(key), fields)).data
export const getTask = async (key, number) => (await api.get(`${projectTasks(key)}/${number}`)).data
export const updateTask = async (key, number, fields) => (await api.patch(`${projectTasks(key)}/${number}`, fields)).data

export function taskResources(key, number) {
    const base = `${projectTasks(key)}/${number}`
    return {
        link: async (other) => (await api.put(`${base}/links`, { number: other })).data,
        unlink: async (other) => (await api.delete(`${base}/links/${other}`)).data,
        attachments: {
            list: async () => (await api.get(`${base}/attachments`)).data,
            async upload(file, onProgress) {
                const form = new FormData()
                form.append('file', file)
                return (await api.post(`${base}/attachments`, form, {
                    onUploadProgress: ({ loaded, total }) => onProgress?.(total ? loaded / total : 0),
                })).data
            },
            remove: (id) => api.delete(`${base}/attachments/${id}`),
        },
        comments: {
            list: async () => (await api.get(`${base}/comments`)).data,
            add: async (body) => (await api.post(`${base}/comments`, { body })).data,
            edit: async (id, body) => (await api.patch(`${base}/comments/${id}`, { body })).data,
            remove: (id) => api.delete(`${base}/comments/${id}`),
        },
    }
}
