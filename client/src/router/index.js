import PlanningPage, { PLANNING_TITLES } from '@/pages/PlanningPage.vue'
import TasksPage from '@/pages/TasksPage.vue'
import NotesPage from '@/pages/NotesPage.vue'
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useProjectsStore } from '@/stores/projects'
import { canAdminister, isAdmin, isWikiOnly } from '@/utils/access'
import AppLayout from '@/layouts/AppLayout.vue'
import AuthPage from '@/pages/AuthPage.vue'
import ProfilePage from '@/pages/ProfilePage.vue'
import ProjectsPage from '@/pages/ProjectsPage.vue'
import DefectsPage from '@/pages/DefectsPage.vue'
import WikiPage from '@/pages/WikiPage.vue'
import NotificationsPage from '@/pages/NotificationsPage.vue'
import { usePageStore } from '@/stores/page'
import { defectCode } from '@/utils/defects'
import AdminPage from '@/pages/admin/AdminPage.vue'
import AdminUsersTab from '@/pages/admin/AdminUsersTab.vue'
import AdminProjectsTab from '@/pages/admin/AdminProjectsTab.vue'
import AdminProjectPage from '@/pages/admin/AdminProjectPage.vue'

const projectKeyOf = (route) => route.params.key.toUpperCase()

/**
 * Крошка: подпись и куда ведёт; последняя крошка — текущая страница, ссылкой не бывает (AppTopbar).
 * meta.breadcrumbs — массив крошек или строк либо функция от маршрута
 */
const crumb = (label, to = null) => ({ label, to })

function projectName(route) {
    const key = projectKeyOf(route)
    return useProjectsStore().items.find((item) => item.key === key)?.name ?? key
}

// Проект — к его вики, раздел — к своему списку
const projectCrumb = (route) => crumb(projectName(route), { name: 'wiki', params: { key: route.params.key } })
const sectionCrumb = (route, label, name) => crumb(label, { name, params: { key: route.params.key } })

// «Биллинг / Дефекты / BUG-12», как в макетах M1–M4
function defectBreadcrumbs(route) {
    const crumbs = [projectCrumb(route), sectionCrumb(route, 'Дефекты', 'defects')]
    if (route.name === 'defect-new') crumbs.push(crumb('Новый'))
    else if (route.params.number) crumbs.push(crumb(defectCode(route.params.number), { name: 'defect', params: { key: route.params.key, number: route.params.number } }))
    if (route.name === 'defect-edit') crumbs.push(crumb('Изменение'))
    return crumbs
}

// «Биллинг / Вики / Импорт реестров: как тестировать / Редактирование», как в макетах N2/N3;
// название страницы кладёт в стор сама страница
function wikiBreadcrumbs(route) {
    const crumbs = [projectCrumb(route), sectionCrumb(route, 'Вики', 'wiki')]
    if (route.params.page) crumbs.push(crumb(usePageStore().title ?? '', { name: 'wiki-page', params: { key: route.params.key, page: route.params.page } }))
    if (route.name === 'wiki-edit') crumbs.push(crumb('Редактирование'))
    return crumbs
}

const optionalNumber = (value) => (value === undefined || value === '' ? null : Number(value))

// Список дефектов слева, справа — сводка, дефект или форма: одна страница на все четыре адреса
function defectsRoute(path, name, mode) {
    return {
        path: `projects/:key/defects${path}`,
        name,
        component: DefectsPage,
        props: (route) => ({
            projectKey: projectKeyOf(route),
            mode,
            number: optionalNumber(route.params.number),
        }),
        meta: { section: 'defects', breadcrumbs: defectBreadcrumbs },
    }
}

// Главная вики, открытая страница и её правка — одна страница с деревом слева
function wikiRoute(path, name) {
    return {
        path: `projects/:key/wiki${path}`,
        name,
        component: WikiPage,
        props: (route) => ({ projectKey: projectKeyOf(route), pageId: optionalNumber(route.params.page), editing: name === 'wiki-edit' }),
        meta: { section: 'wiki', breadcrumbs: wikiBreadcrumbs },
    }
}

const routes = [
    { path: '/login', name: 'login', component: AuthPage, meta: { guest: true } },
    {
        path: '/',
        component: AppLayout,
        children: [
            { path: '', redirect: { name: 'profile' } },
            {
                path: 'profile',
                name: 'profile',
                component: ProfilePage,
                meta: { breadcrumbs: [crumb('Личный кабинет', { name: 'profile' }), crumb('Профиль')] },
            },
            {
                path: 'notifications',
                name: 'notifications',
                component: NotificationsPage,
                meta: { breadcrumbs: ['Уведомления'] },
            },
            {
                path: 'projects',
                name: 'projects',
                component: ProjectsPage,
                meta: { breadcrumbs: ['Проекты'] },
            },
            {
                path: 'projects/:key/tasks/:task(\\d+)?',
                name: 'tasks',
                component: TasksPage,
                props: (route) => ({ projectKey: projectKeyOf(route), number: optionalNumber(route.params.task) }),
                meta: { section: 'tasks', breadcrumbs: (route) => [projectCrumb(route), crumb('Задачи')] },
            },
            ...Object.entries(PLANNING_TITLES).map(([kind, title]) => ({
                path: `projects/:key/${kind}`,
                name: kind,
                component: { ...PlanningPage, projectSection: kind },
                props: (route) => ({ projectKey: projectKeyOf(route), kind }),
                meta: { section: kind, breadcrumbs: (route) => [projectCrumb(route), crumb(title)] },
            })),
            defectsRoute('', 'defects', 'summary'),
            defectsRoute('/new', 'defect-new', 'new'),
            defectsRoute('/:number(\\d+)', 'defect', 'view'),
            defectsRoute('/:number(\\d+)/edit', 'defect-edit', 'edit'),
            { path: 'projects/:key/notes/:note?', name: 'notes', component: NotesPage, props: route => ({projectKey: projectKeyOf(route)}), meta: {section:'notes', breadcrumbs: route => [projectCrumb(route), crumb('Заметки')]} },
            wikiRoute('', 'wiki'),
            wikiRoute('/:page(\\d+)', 'wiki-page'),
            wikiRoute('/:page(\\d+)/edit', 'wiki-edit'),
            {
                path: 'admin',
                component: AdminPage,
                meta: { access: 'manager' },
                children: [
                    // Админ попадает в «Пользователей», лид — в свои проекты
                    {
                        path: '',
                        name: 'admin',
                        redirect: () => ({ name: isAdmin(useAuthStore().user) ? 'admin-users' : 'admin-projects' }),
                    },
                    {
                        path: 'users',
                        name: 'admin-users',
                        component: AdminUsersTab,
                        meta: { access: 'admin', breadcrumbs: [crumb('Администрирование', { name: 'admin' }), crumb('Пользователи')] },
                    },
                    {
                        path: 'projects',
                        name: 'admin-projects',
                        component: AdminProjectsTab,
                        meta: { breadcrumbs: [crumb('Администрирование', { name: 'admin' }), crumb('Проекты')] },
                    },
                    {
                        path: 'projects/:key',
                        name: 'admin-project',
                        component: AdminProjectPage,
                        props: (route) => ({ projectKey: route.params.key }),
                        meta: { breadcrumbs: (route) => [
                            crumb('Администрирование', { name: 'admin' }),
                            crumb('Проекты', { name: 'admin-projects' }),
                            crumb(route.params.key.toUpperCase()),
                        ] },
                    },
                ],
            },
        ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
    history: createWebHistory(),
    routes,
})

// meta.access: 'admin' — только админ, 'manager' — админ или лид хотя бы одного проекта
async function hasAccess(access, user) {
    if (access === 'admin') return isAdmin(user)

    const projects = useProjectsStore()
    if (!projects.loaded) await projects.load()
    return canAdminister(user, projects.led)
}

// Страница входа — только без сессии, всё остальное — только с ней
router.beforeEach(async (to) => {
    const auth = useAuthStore()
    await auth.restoreSession()

    if (to.meta.guest) return auth.isAuthenticated ? { name: 'profile' } : true
    if (!auth.isAuthenticated) return { name: 'login' }
    if (to.meta.access && !(await hasAccess(to.meta.access, auth.user))) return { name: 'profile' }
    if (to.params.key && to.meta.section !== 'wiki' && (await isWikiOnlyIn(to.params.key, auth.user))) {
        return { name: 'wiki', params: { key: to.params.key } }
    }
})

// «Участнику» в проекте открыта только вики (api/src/projects/project.access.ts)
async function isWikiOnlyIn(key, user) {
    const projects = useProjectsStore()
    if (!projects.loaded) await projects.load()
    return isWikiOnly(user, projects.items.find((project) => project.key === key.toUpperCase()))
}

export default router
