import { assetUrl } from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import { useProjectsStore } from '@/stores/projects'
import { isWikiOnly } from '@/utils/access'

/**
 * Что нужно элементам внутри текста (provide 'wikiContext'): проект, ссылки на вложения страницы и можно ли
 * открывать разделы TMS — «Участнику» они закрыты, элементы TMS он видит без ссылок.
 * host — компонент с projectKey и attachments; геттеры держат реактивность
 */
export function wikiContext(host) {
    return {
        get projectKey() {
            return host.projectKey
        },
        get canOpenTms() {
            return canOpenTms(host.projectKey)
        },
        attachmentUrl(id) {
            const attachment = host.attachments.find((candidate) => candidate.id === id)
            return attachment ? assetUrl(attachment.url) : null
        },
    }
}

/** Разделы TMS за пределами вики открыты всем, кроме «Участника» */
export function canOpenTms(projectKey) {
    const project = useProjectsStore().items.find((item) => item.key === projectKey)
    return !isWikiOnly(useAuthStore().user, project)
}
