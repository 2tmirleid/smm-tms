import { api } from '@/api/http'

const defects = (key) => `/projects/${key}/defects`
const defect = (key, number) => `${defects(key)}/${number}`

/** Дефекты проекта от новых к старым; filter: { run, scenario } — только найденные там */
export async function listDefects(key) {
    const { data } = await api.get(defects(key))
    return data
}

export async function getDefect(key, number) {
    const { data } = await api.get(defect(key, number))
    return data
}

/** fields: поля дефекта + links: [{ runNumber, scenarioNumber, stepIndex }] + attachmentIds — вложения прогона для копии */
export async function createDefect(key, fields) {
    const { data } = await api.post(defects(key), fields)
    return data
}

export async function updateDefect(key, number, changes) {
    const { data } = await api.patch(defect(key, number), changes)
    return data
}

export async function deleteDefect(key, number) {
    await api.delete(defect(key, number))
}

export async function uploadDefectAttachment(key, number, file, onProgress) {
    const form = new FormData()
    form.append('file', file)
    const { data } = await api.post(`${defect(key, number)}/attachments`, form, {
        onUploadProgress: (event) => onProgress?.(event.total ? event.loaded / event.total : 0),
    })
    return data
}

export async function deleteDefectAttachment(key, number, id) {
    await api.delete(`${defect(key, number)}/attachments/${id}`)
}

export async function listDefectComments(key, number) {
    const { data } = await api.get(`${defect(key, number)}/comments`)
    return data
}

export async function addDefectComment(key, number, body) {
    const { data } = await api.post(`${defect(key, number)}/comments`, { body })
    return data
}

export async function editDefectComment(key, number, id, body) {
    const { data } = await api.patch(`${defect(key, number)}/comments/${id}`, { body })
    return data
}

export async function deleteDefectComment(key, number, id) {
    await api.delete(`${defect(key, number)}/comments/${id}`)
}
