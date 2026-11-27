const MONTHS_GENITIVE = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]

const MONTHS_SHORT_GENITIVE = [
    'янв.', 'февр.', 'марта', 'апр.', 'мая', 'июня',
    'июля', 'авг.', 'сент.', 'окт.', 'нояб.', 'дек.',
]

// Срок — дата без времени (2026-09-25): разбираем как местную, иначе в западных поясах «уедет» на день
export function parseDate(value) {
    const [year, month, day] = value.split('-').map(Number)
    return new Date(year, month - 1, day)
}

// «с окт. 2024» — как в блоке «Проекты и роли» макета I1
export function sinceShort(date) {
    const d = new Date(date)
    return `с ${MONTHS_SHORT_GENITIVE[d.getMonth()]} ${d.getFullYear()}`
}

// «октября 2024» — для подписи «В команде с октября 2024»
export function monthYearGenitive(date) {
    const d = new Date(date)
    return `${MONTHS_GENITIVE[d.getMonth()]} ${d.getFullYear()}`
}

// «17 сент.», а для прошлых лет — «17 сент. 2025», как «изменён 17 сент.» в макете J2
export function dayMonthShort(date) {
    const d = new Date(date)
    const year = d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`
    return `${d.getDate()} ${MONTHS_SHORT_GENITIVE[d.getMonth()]}${year}`
}

// «14:32»
export const timeShort = (date) => new Date(date).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })

// «17 сент., 14:32» — для истории и комментариев
export function dateTimeShort(date) {
    return `${dayMonthShort(date)}, ${timeShort(date)}`
}

// «12 мин назад», «2 ч назад», «сегодня», «вчера», «19 сент.» — как время в списке дефектов (макет M1)
export function timeAgo(date) {
    const minutes = Math.floor((Date.now() - new Date(date)) / 60_000)
    if (minutes < 1) return 'только что'
    if (minutes < 60) return `${minutes} мин назад`
    if (minutes < 6 * 60) return `${Math.floor(minutes / 60)} ч назад`
    const day = relativeDay(date)
    return day.startsWith('сегодня') ? 'сегодня' : day.startsWith('вчера') ? 'вчера' : day
}

// «сегодня, 10:05», «вчера, 02:40», а раньше — «21 сент.», как столбец «Начат» в макете L1
export function relativeDay(date) {
    const d = new Date(date)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const days = Math.round((today - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86_400_000)
    if (days === 0) return `сегодня, ${timeShort(d)}`
    if (days === 1) return `вчера, ${timeShort(d)}`
    return dayMonthShort(d)
}
