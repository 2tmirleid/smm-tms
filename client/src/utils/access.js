// Те же правила проверяет сервер; здесь — только чтобы не показывать недоступное

export const isAdmin = (user) => user?.role === 'admin'

// «Администрирование»: админу — всё, лиду — вкладка «Проекты» с его проектами
export const canAdminister = (user, ledProjects) => isAdmin(user) || ledProjects.length > 0

// «Участник» (api/src/projects/project.access.ts): в проекте ему открыта только вики
export const isWikiOnly = (user, project) => !isAdmin(user) && project?.myRole === 'member'

// Сценарии (api/src/scenarios/scenario.access.ts): архивный проект — только чтение,
// править — лид, QA и AQA, удалять — лид, комментировать — все участники. Админ может всё
const canWrite = (user, project, roles) =>
    Boolean(project) && !project.archived && (isAdmin(user) || roles.includes(project.myRole))

export const canEditScenarios = (user, project) => canWrite(user, project, ['lead', 'qa', 'aqa'])
export const canDeleteScenarios = (user, project) => canWrite(user, project, ['lead'])
export const canModerateProjectComments = (user, project) => canWrite(user, project, ['lead'])
export const canComment = (user, project) => canWrite(user, project, ['lead', 'qa', 'aqa', 'analyst'])

// Тест-планы (api/src/plans/test.plan.service.ts): создают, меняют и архивируют лид, QA, AQA и админ; удаляют лид и админ
export const canManagePlans = (user, project) => canWrite(user, project, ['lead', 'qa', 'aqa'])
export const canDeletePlans = (user, project) => canWrite(user, project, ['lead'])

/** Кому можно назначать сценарии плана: аналитик только смотрит */
export const PLAN_EXECUTOR_ROLES = Object.freeze(['lead', 'qa', 'aqa'])

// Прогоны (api/src/runs/test.run.service.ts): запускают и завершают лид, QA, AQA и админ, удаляют лид и админ;
// отмечают результаты — лид, QA и AQA, в том числе за коллегу
export const canManageRuns = (user, project) => canWrite(user, project, ['lead', 'qa', 'aqa'])
export const canDeleteRuns = (user, project) => canWrite(user, project, ['lead'])
export const canExecuteRuns = (user, project) => canWrite(user, project, PLAN_EXECUTOR_ROLES)

// Дефекты (api/src/defects/defect.service.ts): заводят и меняют лид, QA и AQA, удаляет лид; комментируют все — canComment
export const canEditDefects = (user, project) => canWrite(user, project, ['lead', 'qa', 'aqa'])
export const canDeleteDefects = (user, project) => canWrite(user, project, ['lead'])

// Вики (api/src/wiki/wiki.access.ts): страницы и разделы создают, разделы и порядок меняют все участники;
// правит страницу её автор, владелец или лид — это сервер присылает в page.canEdit; закрепляет лид
export const canWriteWiki = (user, project) => canWrite(user, project, ['lead', 'qa', 'aqa', 'analyst', 'member'])
export const canPinWiki = (user, project) => canWrite(user, project, ['lead'])
