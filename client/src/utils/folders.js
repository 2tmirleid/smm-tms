const byPosition = (a, b) => a.position - b.position || a.id - b.id

export function foldersByParent(folders) {
    const groups = new Map()
    for (const folder of [...folders].sort(byPosition)) {
        if (!groups.has(folder.parentId)) groups.set(folder.parentId, [])
        groups.get(folder.parentId).push(folder)
    }
    return groups
}

export function folderOrder(folders) {
    const children = foldersByParent(folders)
    const order = new Map([[null, 0]])
    const walk = (parentId) => (children.get(parentId) ?? []).forEach((folder) => {
        order.set(folder.id, order.size)
        walk(folder.id)
    })
    walk(null)
    return order
}

/** Папка и все вложенные в неё на любой глубине */
export function subtreeIds(folders, rootId) {
    const children = foldersByParent(folders)
    const ids = [rootId]
    for (let i = 0; i < ids.length; i++) ids.push(...(children.get(ids[i]) ?? []).map((folder) => folder.id))
    return ids
}

/** Названия папок от корня до folderId — для «Платежи › Импорт реестров › Валидация строк» */
export function folderPath(folders, folderId) {
    const byId = new Map(folders.map((folder) => [folder.id, folder]))
    const path = []
    for (let folder = byId.get(folderId); folder; folder = byId.get(folder.parentId)) path.unshift(folder.name)
    return path
}
