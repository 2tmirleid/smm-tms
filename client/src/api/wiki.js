import { api } from '@/api/http'

const wiki = (key) => `/projects/${key}/wiki`
const page = (key, id) => `${wiki(key)}/pages/${id}`

// --- Разделы ---------------------------------------------------------------

export async function listWikiSections(key) {
    const { data } = await api.get(`${wiki(key)}/sections`)
    return data
}

export async function createWikiSection(key, name, parentId = null) {
    const { data } = await api.post(`${wiki(key)}/sections`, { name, parentId })
    return data
}

export async function renameWikiSection(key, id, name) {
    const { data } = await api.patch(`${wiki(key)}/sections/${id}`, { name })
    return data
}

export async function moveWikiSection(key, id, sectionId, position) {
    await api.post(`${wiki(key)}/sections/${id}/move`, { sectionId, position })
}

export async function deleteWikiSection(key, id) {
    await api.delete(`${wiki(key)}/sections/${id}`)
}

// --- Страницы --------------------------------------------------------------

export async function listWikiPages(key, search = '') {
    const { data } = await api.get(`${wiki(key)}/pages`, { params: search ? { search } : {} })
    return data
}

export async function getWikiPage(key, id) {
    const { data } = await api.get(page(key, id))
    return data
}

/** fields: title, sectionId, reviewIntervalMonths */
export async function createWikiPage(key, fields) {
    const { data } = await api.post(`${wiki(key)}/pages`, fields)
    return data
}

/** changes: title, reviewIntervalMonths, ownerId */
export async function updateWikiPage(key, id, changes) {
    const { data } = await api.patch(page(key, id), changes)
    return data
}

export async function deleteWikiPage(key, id) {
    await api.delete(page(key, id))
}

export async function moveWikiPage(key, id, sectionId, position) {
    await api.post(`${page(key, id)}/move`, { sectionId, position })
}

export async function setWikiPagePinned(key, id, pinned) {
    const { data } = pinned ? await api.post(`${page(key, id)}/pin`) : await api.delete(`${page(key, id)}/pin`)
    return data
}

export async function markWikiPageOutdated(key, id, reason) {
    const { data } = await api.post(`${page(key, id)}/outdated`, { reason })
    return data
}

export async function confirmWikiPage(key, id) {
    const { data } = await api.post(`${page(key, id)}/review`)
    return data
}

// --- Комментарии -----------------------------------------------------------

export async function listWikiComments(key, id) {
    const { data } = await api.get(`${page(key, id)}/comments`)
    return data
}

export async function addWikiComment(key, id, body) {
    const { data } = await api.post(`${page(key, id)}/comments`, { body })
    return data
}

export async function editWikiComment(key, id, commentId, body) {
    const { data } = await api.patch(`${page(key, id)}/comments/${commentId}`, { body })
    return data
}

export async function deleteWikiComment(key, id, commentId) {
    await api.delete(`${page(key, id)}/comments/${commentId}`)
}

// --- Редактор --------------------------------------------------------------

/** fields: title, content, sectionId, ownerId, reviewIntervalMonths, tags → { draftSavedAt } */
export async function saveWikiDraft(key, id, fields) {
    const { data } = await api.put(`${page(key, id)}/draft`, fields)
    return data
}

export async function discardWikiDraft(key, id) {
    await api.delete(`${page(key, id)}/draft`)
}

/** fields — как у черновика, плюс changeNote */
export async function publishWikiPage(key, id, fields) {
    const { data } = await api.post(`${page(key, id)}/publish`, fields)
    return data
}

export async function listWikiVersions(key, id) {
    const { data } = await api.get(`${page(key, id)}/versions`)
    return data
}

export async function getWikiVersion(key, id, version) {
    const { data } = await api.get(`${page(key, id)}/versions/${version}`)
    return data
}

export async function uploadWikiAttachment(key, id, file) {
    const form = new FormData()
    form.append('file', file)
    const { data } = await api.post(`${page(key, id)}/attachments`, form)
    return data
}

export async function deleteWikiAttachment(key, id, attachmentId) {
    await api.delete(`${page(key, id)}/attachments/${attachmentId}`)
}

/** Сценарии папки (folderId) или по номерам (numbers) с результатом последнего прогона — для живых блоков */
// Дефекты, план и прогон для живых блоков — через вики: их видит и «Участник», которому разделы закрыты
export async function listDefectEmbeds(key) {
    const { data } = await api.get(`${wiki(key)}/embeds/defects`)
    return data
}

export async function getDefectEmbed(key, number) {
    const { data } = await api.get(`${wiki(key)}/embeds/defects/${number}`)
    return data
}

// --- Шаблоны ---------------------------------------------------------------

export async function listWikiTemplates(key) {
    const { data } = await api.get(`${wiki(key)}/templates`)
    return data
}

export async function getWikiTemplate(key, id) {
    const { data } = await api.get(`${wiki(key)}/templates/${id}`)
    return data
}

/** Шаблон из страницы; fields: name, description, icon */
export async function createWikiTemplate(key, pageId, fields) {
    const { data } = await api.post(`${page(key, pageId)}/template`, fields)
    return data
}

export async function updateWikiTemplate(key, id, changes) {
    const { data } = await api.patch(`${wiki(key)}/templates/${id}`, changes)
    return data
}

export async function deleteWikiTemplate(key, id) {
    await api.delete(`${wiki(key)}/templates/${id}`)
}
