export const TOAST = Object.freeze({
    TITLES: {
        AUTH: {
            SUCCESS: 'Авторизация прошла успешно',
            ERROR: 'Ошибка авторизации',
            LOGOUT_ERROR: 'Не удалось выйти',
        },
        AVATAR: {
            SUCCESS: 'Аватар обновлён',
            ERROR: 'Не удалось обновить аватар',
        },
        USERS: {
            LOAD_ERROR: 'Не удалось загрузить пользователей',
            CREATED: 'Пользователь создан',
            SAVED: 'Изменения сохранены',
            SAVE_ERROR: 'Не удалось сохранить',
            BLOCKED: 'Пользователь заблокирован',
            UNBLOCKED: 'Пользователь разблокирован',
            ACTION_ERROR: 'Не удалось выполнить действие',
        },
        PROJECTS: {
            LOAD_ERROR: 'Не удалось загрузить проекты',
            CREATED: 'Проект создан',
            SAVED: 'Изменения сохранены',
            SAVE_ERROR: 'Не удалось сохранить',
            ARCHIVED: 'Проект в архиве',
            UNARCHIVED: 'Проект возвращён из архива',
            MEMBER_ADDED: 'Участник добавлен',
            MEMBER_REMOVED: 'Участник убран из проекта',
            ROLE_CHANGED: 'Роль изменена',
            LEAD_CHANGED: 'Лид проекта изменён',
            ACTION_ERROR: 'Не удалось выполнить действие',
        },
        CI: {
            LOAD_ERROR: 'Не удалось загрузить токены',
            CREATED: 'Токен выпущен',
            REVOKED: 'Токен отозван',
            CONNECTED: 'Подключение к GitLab сохранено',
            DISCONNECTED: 'GitLab отключён',
            LAUNCHED: 'Пайплайн запущен',
            LAUNCH_ERROR: 'Не удалось запустить',
            ACTION_ERROR: 'Не удалось выполнить действие',
            COPIED: 'Скопировано',
        },
        SCENARIOS: {
            LOAD_ERROR: 'Не удалось загрузить сценарии',
            CREATED: 'Сценарий создан',
            SAVED: 'Изменения сохранены',
            SAVE_ERROR: 'Не удалось сохранить',
            DELETED: 'Сценарий удалён',
            BULK_DELETED: 'Сценарии удалены',
            BULK_UPDATED: 'Сценарии изменены',
            FOLDER_DELETED: 'Папка удалена',
            FILTER_SAVED: 'Фильтр сохранён',
            LINK_COPIED: 'Ссылка скопирована',
            UPLOAD_ERROR: 'Не удалось загрузить файл',
            IMPORTED: 'Сценарии импортированы',
            IMPORT_ERROR: 'Не удалось импортировать',
            EXPORT_ERROR: 'Не удалось выгрузить сценарий',
            ACTION_ERROR: 'Не удалось выполнить действие',
        },
        PLANS: {
            LOAD_ERROR: 'Не удалось загрузить тест-планы',
            CREATED: 'Тест-план создан',
            SAVED: 'Изменения сохранены',
            SAVE_ERROR: 'Не удалось сохранить',
            ARCHIVED: 'План в архиве',
            UNARCHIVED: 'План возвращён из архива',
            DELETED: 'Тест-план удалён',
            ADDED: 'Сценарии добавлены в план',
            ACTION_ERROR: 'Не удалось выполнить действие',
        },
        ATTACHMENTS: {
            LOAD_ERROR: 'Не удалось загрузить вложения',
            UPLOAD_ERROR: 'Не удалось загрузить файл',
            ACTION_ERROR: 'Не удалось выполнить действие',
        },
        COMMENTS: {
            LOAD_ERROR: 'Не удалось загрузить комментарии',
            ACTION_ERROR: 'Не удалось выполнить действие',
        },
        WIKI: {
            LOAD_ERROR: 'Не удалось загрузить вики',
            PAGE_CREATED: 'Страница создана',
            PAGE_DELETED: 'Страница удалена',
            SECTION_DELETED: 'Раздел удалён',
            PINNED: 'Страница закреплена',
            UNPINNED: 'Страница откреплена',
            MARKED_OUTDATED: 'Отмечено: устарело',
            CONFIRMED: 'Актуальность подтверждена',
            PUBLISHED: 'Страница опубликована',
            TEMPLATE_CREATED: 'Шаблон создан',
            TEMPLATE_SAVED: 'Шаблон сохранён',
            TEMPLATE_DELETED: 'Шаблон удалён',
            UPLOAD_ERROR: 'Не удалось загрузить файл',
            SAVE_ERROR: 'Не удалось сохранить',
            ACTION_ERROR: 'Не удалось выполнить действие',
        },
        DEFECTS: {
            LOAD_ERROR: 'Не удалось загрузить дефекты',
            CREATED: 'Дефект заведён',
            SAVED: 'Изменения сохранены',
            SAVE_ERROR: 'Не удалось сохранить',
            DELETED: 'Дефект удалён',
            LINKED: 'Дефект привязан',
            UPLOAD_ERROR: 'Не удалось загрузить файл',
            ACTION_ERROR: 'Не удалось выполнить действие',
        },
        RUNS: {
            LOAD_ERROR: 'Не удалось загрузить прогоны',
            STARTED: 'Прогон запущен',
            SAVED: 'Изменения сохранены',
            COMPLETED: 'Прогон завершён',
            ABORTED: 'Прогон прерван',
            DELETED: 'Прогон удалён',
            RESULT_SAVED: 'Результат сохранён',
            SAVE_ERROR: 'Не удалось сохранить',
            UPLOAD_ERROR: 'Не удалось загрузить файл',
            ACTION_ERROR: 'Не удалось выполнить действие',
        },
    },
    DESCRIPTIONS: {
        UNFILLED_FIELDS: 'Заполнены не все поля',
        INVALID_EMAIL: 'Почта указана в неверном формате',
        INVALID_USERNAME: 'Ник: от 5 до 32 символов — латинские буквы, цифры и _, без @',
        INVALID_PROJECT_KEY: 'Ключ: от 2 до 10 латинских букв и цифр, начинается с буквы',
        AUTH: {
            PASSWD_REQUIREMENTS: 'Пароль не отвечает требованиям',
            PASSWD_LENGTH: 'От 8 до 16 символов',
            PASSWD_SPECIAL: 'Минимум 1 специальный символ (!@#$%^&*)',
            PASSWD_LATIN: 'Только латинские буквы',
            PASSWD_UPPERCASE: 'Минимум 1 заглавная буква',
        },
        AVATAR: {
            FORMAT: 'Подходят только JPEG, PNG и GIF',
            SIZE: 'Файл больше 5 МБ',
        },
    },
})

// Те же ограничения проверяет сервер (api/src/users/avatar.storage.ts)
export const AVATAR = Object.freeze({
    TYPES: ['image/jpeg', 'image/png', 'image/gif'],
    MAX_SIZE: 5 * 1024 * 1024,
})

export const SYSTEM_ROLES = Object.freeze({
    admin: 'Администратор',
    user: 'Пользователь',
})

export const PROJECT_ROLES = Object.freeze({
    lead: 'Лид',
    qa: 'QA',
    aqa: 'AQA',
    analyst: 'Аналитик',
    member: 'Участник',
})

// Пояснения к ролям в списках выбора роли
export const PROJECT_ROLE_HINTS = Object.freeze({
    member: 'только вики',
})

// Роли, которые назначаются обычным добавлением; лидом становятся только передачей лидерства
export const MEMBER_ROLES = Object.freeze(['qa', 'aqa', 'analyst', 'member'])

// Палитра плашек проектов (цвета — в main.css, --project-*); первые три — из макета I1
export const PROJECT_COLORS = Object.freeze(['indigo', 'teal', 'brown', 'violet', 'rose', 'orange', 'green', 'slate'])
