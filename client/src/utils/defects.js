import { plural } from '@/utils/user'

/** BUG-12 */
export const defectCode = (number) => `BUG-${number}`

export const defectsLabel = (count) => `${count} ${plural(count, ['дефект', 'дефекта', 'дефектов'])}`

export const DEFECT_STATUSES = Object.freeze({
    new: 'Новый',
    in_progress: 'В работе',
    fixed: 'Исправлен, ждёт проверки',
    reopened: 'Переоткрыт',
    closed: 'Закрыт',
    rejected: 'Отклонён',
})

/** Подписи в чипах, как в списке макета M1 */
export const DEFECT_STATUS_SHORT = Object.freeze({ ...DEFECT_STATUSES, fixed: 'Ждёт проверки' })

/** Открытые — всё, кроме закрытых и отклонённых (то же на сервере: OPEN_DEFECT_STATUSES) */
export const OPEN_DEFECT_STATUSES = Object.freeze(['new', 'in_progress', 'fixed', 'reopened'])
export const isOpenDefect = (defect) => OPEN_DEFECT_STATUSES.includes(defect.status)

export const DEFECT_SEVERITIES = Object.freeze({
    blocker: 'Блокер',
    critical: 'Критический',
    high: 'Высокий',
    medium: 'Средний',
    low: 'Низкий',
})

/** Порядок для сортировки «по серьёзности»: блокер — первым */
export const SEVERITY_RANK = Object.freeze({ blocker: 0, critical: 1, high: 2, medium: 3, low: 4 })
