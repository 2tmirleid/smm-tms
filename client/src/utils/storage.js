// Настройки интерфейса в localStorage. Хранилище может быть недоступно (приватный режим) —
// тогда просто ничего не запоминаем

export function readStored(key, fallback = null) {
    try {
        const raw = localStorage.getItem(key)
        return raw === null ? fallback : JSON.parse(raw)
    } catch {
        return fallback
    }
}

export function removeStored(key) {
    try {
        localStorage.removeItem(key)
    } catch {
        // нечего убирать
    }
}

export function writeStored(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value))
    } catch {
        // не запомнили — не страшно
    }
}
