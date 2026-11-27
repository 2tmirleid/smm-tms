<template>
  <!-- Безопасно: markdown-it с html: false экранирует любую разметку из текста (см. utils/markdown.js) -->
  <div class="md" v-html="html"></div>
</template>

<script>
import {renderComment, renderMarkdown} from "@/utils/markdown";

export default {
  name: 'MarkdownText',

  props: {
    text: { type: String, default: '' },
    /** Комментарий: «@ник» подсвечен */
    mentions: { type: Boolean, default: false },
  },

  computed: {
    html() {
      return this.mentions ? renderComment(this.text) : renderMarkdown(this.text)
    },
  },
}
</script>

<style scoped>
.md {
  overflow-wrap: anywhere;
}

.md :deep(p),
.md :deep(ul),
.md :deep(ol),
.md :deep(pre),
.md :deep(blockquote) {
  margin: 0;
}

.md :deep(* + p),
.md :deep(* + ul),
.md :deep(* + ol),
.md :deep(* + pre),
.md :deep(* + blockquote) {
  margin-top: 6px;
}

.md :deep(ul),
.md :deep(ol) {
  padding-left: 20px;
  line-height: 1.7;
}

/* `код` — как billing_seed_v3 в макете J2 */
.md :deep(code) {
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--bg-code);
  font-family: var(--font-mono);
  font-size: .86em;
  color: var(--fg-strong-2);
}

.md :deep(pre) {
  overflow-x: auto;
  padding: 10px 12px;
  border-radius: var(--r-md);
  background: var(--bg-code);
}

.md :deep(pre code) {
  padding: 0;
  background: none;
}

.md :deep(.mention) {
  padding: 0 3px;
  border-radius: 4px;
  background: var(--brand-soft);
  font-weight: 500;
  color: var(--brand-fill);
}

.md :deep(a) {
  color: var(--brand);
  text-decoration: none;
}

.md :deep(a:hover) {
  text-decoration: underline;
}

.md :deep(blockquote) {
  padding-left: 12px;
  border-left: 2px solid var(--border);
  color: var(--fg-secondary);
}

.md :deep(h1),
.md :deep(h2),
.md :deep(h3),
.md :deep(h4) {
  margin: 10px 0 4px;
  font-size: 1em;
  font-weight: 600;
}
</style>
