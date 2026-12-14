export const TASK_STATUSES = Object.freeze({
    open: 'Открыто',
    analysis: 'Аналитика',
    in_progress: 'В работе',
    review: 'Ревью',
    done: 'Готово',
})

export const TASK_TYPES = Object.freeze({ task: 'Задача', bug: 'Ошибка' })
export const TASK_PRIORITIES = Object.freeze({ low: 'Низкий', important: 'Важный', critical: 'Критический' })

export const taskCode = (key, number) => `${key}-${number}`
