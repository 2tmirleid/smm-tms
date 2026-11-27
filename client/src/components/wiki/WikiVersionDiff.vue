<template>
  <div class="diff">
    <h2 class="diff__title">
      <template v-if="titleParts">
        <span v-for="(part, index) in titleParts" :key="index" :class="`diff__${part.change}`">{{ part.text }}</span>
      </template>
      <template v-else>{{ after.title }}</template>
    </h2>

    <p class="diff__summary">
      <template v-if="before">
        Изменения относительно версии {{ before.version }}:
        <span class="diff__count diff__count--add">+{{ stats.added }}</span>
        <span class="diff__count diff__count--del">−{{ stats.removed }}</span>
        <span class="diff__count diff__count--edit">~{{ stats.edited }}</span>
        <template v-if="!stats.added && !stats.removed && !stats.edited"> текст не менялся</template>
      </template>
      <template v-else>Первая версия — весь текст новый</template>
    </p>

    <div class="diff__blocks">
      <template v-for="row in rows" :key="row.key">
        <button v-if="row.folded" class="diff__fold" type="button" @click="unfold(row.key)">
          … {{ unchangedLabel(row.count) }}
        </button>
        <div v-else class="diff__block" :class="[`diff__block--${row.change}`, `diff__block--${row.kind}`]">
          <span class="diff__mark" aria-hidden="true">{{ MARKS[row.change] }}</span>
          <span class="diff__text">
            <template v-if="row.parts">
              <span v-for="(part, index) in row.parts" :key="index" :class="`diff__${part.change}`">{{ part.text }}</span>
            </template>
            <template v-else>{{ row.text }}</template>
          </span>
        </div>
      </template>
    </div>
  </div>
</template>

<script>
import {diffBlocks, diffStats, diffWords} from "@/utils/wikiDiff";
import {plural} from "@/utils/user";

// Неизменённых блоков подряд больше — сворачиваем середину, по краям оставляем по одному для контекста
const FOLD_AFTER = 4
const MARKS = { same: '', add: '+', del: '−', edit: '~' }

/**
 * Что изменилось в версии страницы по сравнению с предыдущей: добавленные блоки — зелёным, удалённые — красным
 * и зачёркнутым, в изменённых — слова. before null — первая версия, весь текст новый
 */
export default {
  name: 'WikiVersionDiff',

  props: {
    /** { version, title, content } */
    before: { type: Object, default: null },
    after: { type: Object, required: true },
  },

  data() {
    return { MARKS, unfolded: [] }
  },

  computed: {
    blocks() {
      return diffBlocks(this.before?.content ?? { type: 'doc', content: [] }, this.after.content)
    },

    stats() {
      return diffStats(this.blocks)
    },

    titleParts() {
      if (!this.before || this.before.title === this.after.title) return null
      return diffWords(this.before.title, this.after.title)
    },

    // Длинные участки без изменений — «… 12 блоков без изменений»
    rows() {
      const rows = []
      let run = []
      const flush = () => {
        const key = `fold-${run[0]?.key}`
        if (run.length > FOLD_AFTER && !this.unfolded.includes(key)) {
          rows.push(run[0], { key, folded: true, count: run.length - 2 }, run.at(-1))
        } else rows.push(...run)
        run = []
      }
      this.blocks.forEach((block, index) => {
        const row = { ...block, key: `b-${index}` }
        if (block.change === 'same') run.push(row)
        else {
          flush()
          rows.push(row)
        }
      })
      flush()
      return rows
    },
  },

  watch: {
    after() {
      this.unfolded = []
    },
  },

  methods: {
    unfold(key) {
      this.unfolded.push(key)
    },

    unchangedLabel(count) {
      return `${count} ${plural(count, ['блок', 'блока', 'блоков'])} без изменений`
    },
  },
}
</script>

<style scoped>
.diff__title {
  margin: 0 0 6px;
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -.015em;
}

.diff__summary {
  margin: 0 0 16px;
  font-size: var(--text-xs);
  color: var(--fg-muted);
}

.diff__count {
  margin-left: 6px;
  font-family: var(--font-mono);
  font-size: 12.5px;
  font-weight: 500;
}

.diff__count--add { color: var(--run-passed-fg); }
.diff__count--del { color: var(--run-failed-fg); }
.diff__count--edit { color: var(--run-blocked-fg); }

.diff__blocks {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.diff__block {
  display: flex;
  gap: 10px;
  padding: 5px 10px 5px 0;
  border-radius: 4px;
  font-size: var(--text-body);
  line-height: 1.6;
  color: var(--fg-strong-2);
}

.diff__mark {
  flex-shrink: 0;
  width: 18px;
  font-family: var(--font-mono);
  font-weight: 600;
  text-align: center;
}

.diff__text {
  flex: 1;
  min-width: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.diff__block--same {
  color: var(--fg-muted);
}

.diff__block--add {
  background: var(--run-passed-bg);
}

.diff__block--add .diff__mark { color: var(--run-passed-fg); }

.diff__block--del {
  background: var(--run-failed-bg);
}

.diff__block--del .diff__text {
  text-decoration: line-through;
  text-decoration-color: color-mix(in srgb, var(--run-failed-fg) 50%, transparent);
}

.diff__block--del .diff__mark { color: var(--run-failed-fg); }

.diff__block--edit {
  background: var(--run-blocked-row);
}

.diff__block--edit .diff__mark { color: var(--run-blocked-fg); }

/* Вид блока — как в тексте: заголовки крупнее, пункты с маркером, строки таблиц моноширинно */
.diff__block--h2 .diff__text { font-size: 19px; font-weight: 600; }
.diff__block--h3 .diff__text { font-size: 16.5px; font-weight: 600; }
.diff__block--li .diff__text::before { content: '•  '; color: var(--fg-icon); }
.diff__block--task .diff__text::before { content: '☐  '; color: var(--fg-icon); }
.diff__block--quote .diff__text,
.diff__block--callout .diff__text { padding-left: 10px; border-left: 2px solid var(--border); }
.diff__block--code .diff__text,
.diff__block--row .diff__text { font-family: var(--font-mono); font-size: 13px; }
.diff__block--element .diff__text { font-style: italic; }

/* Слова внутри изменённого блока */
.diff__add {
  border-radius: 3px;
  background: color-mix(in srgb, var(--run-passed) 22%, transparent);
  color: var(--run-passed-fg);
}

.diff__del {
  border-radius: 3px;
  background: color-mix(in srgb, var(--run-failed) 18%, transparent);
  color: var(--run-failed-fg);
  text-decoration: line-through;
}

.diff__fold {
  align-self: flex-start;
  margin: 2px 0 2px 28px;
  padding: 2px 8px;
  border: 0;
  border-radius: 4px;
  background: var(--bg-muted);
  font: inherit;
  font-size: 12.5px;
  color: var(--fg-muted);
  cursor: pointer;
}

.diff__fold:hover {
  color: var(--brand-fill);
}
</style>
