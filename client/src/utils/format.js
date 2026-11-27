const UNITS = ['Б', 'КБ', 'МБ', 'ГБ', 'ТБ']

// 1536 → «1,5 КБ»
export function formatSize(bytes) {
    let value = bytes
    let unit = 0
    while (value >= 1024 && unit < UNITS.length - 1) {
        value /= 1024
        unit++
    }
    const digits = unit === 0 || value >= 10 ? 0 : 1
    return `${value.toLocaleString('ru-RU', { maximumFractionDigits: digits })} ${UNITS[unit]}`
}
