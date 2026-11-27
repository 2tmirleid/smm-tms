import MarkdownIt from 'markdown-it'

// html: false — разметка из текста экранируется, поэтому результат можно вставлять через v-html.
// Опасные ссылки (javascript: и т. п.) markdown-it отбрасывает сам
const md = new MarkdownIt({ html: false, linkify: true, breaks: true })

// Ссылки из текста сценария открываются в новой вкладке
const renderLink = md.renderer.rules.link_open ?? ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options))
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    tokens[idx].attrSet('target', '_blank')
    tokens[idx].attrSet('rel', 'noopener noreferrer')
    return renderLink(tokens, idx, options, env, self)
}

export const renderMarkdown = (text) => md.render(text ?? '')

// Упоминание «@ник» в комментариях (ник — латиница, цифры и _): подсвечиваем, ссылкой не делаем
const MENTION = /(^|[^\p{L}\p{N}_])@([A-Za-z0-9_]{5,32})(?![A-Za-z0-9_])/gu
const mentions = new MarkdownIt({ html: false, linkify: true, breaks: true })
mentions.renderer.rules.link_open = md.renderer.rules.link_open
mentions.core.ruler.after('inline', 'mention', (state) => {
    for (const block of state.tokens) {
        if (block.type !== 'inline' || !block.children) continue
        let insideLink = 0
        block.children = block.children.flatMap((token) => {
            if (token.type === 'link_open') insideLink += 1
            if (token.type === 'link_close') insideLink -= 1
            if (token.type !== 'text' || insideLink || !MENTION.test(token.content)) return [token]
            MENTION.lastIndex = 0
            const parts = []
            let last = 0
            for (const match of token.content.matchAll(MENTION)) {
                const start = match.index + match[1].length
                parts.push(textToken(state, token.content.slice(last, start)))
                const html = new state.Token('html_inline', '', 0)
                html.content = `<span class="mention">@${match[2]}</span>`
                parts.push(html)
                last = start + match[2].length + 1
            }
            parts.push(textToken(state, token.content.slice(last)))
            return parts.filter((part) => part.type !== 'text' || part.content)
        })
    }
})

function textToken(state, content) {
    const token = new state.Token('text', '', 0)
    token.content = content
    return token
}

/** Комментарий: Markdown и подсвеченные «@ник» */
export const renderComment = (text) => mentions.render(text ?? '')

/** Для коротких текстов (шаги): без обёртки <p> */
export const renderMarkdownInline = (text) => md.renderInline(text ?? '')
