import { reactive } from 'vue'

const MAX_VISIBLE = 3

export const toastState = reactive({ items: [] })
let seq = 0

function push(type, title, description = '', args = []) {
    const id = ++seq
    toastState.items.push({ id, type, title, description, args })
    if (toastState.items.length > MAX_VISIBLE) toastState.items.shift()
    return id
}

export const toaster = {
    success: (title, description, args) => push('success', title, description, args),
    warning: (title, description, args) => push('warning', title, description, args),
    error:   (title, description, args) => push('error',   title, description, args),

    remove(id) {
        const i = toastState.items.findIndex((t) => t.id === id)
        if (i !== -1) toastState.items.splice(i, 1)
    },
    clear() {
        toastState.items.length = 0
    },
}

export default {
    install(app) {
        app.config.globalProperties.$toast = toaster
    },
}