<template>
  <div class="home">
    <header class="home__head">
      <span class="home__titles">
        <h1 class="home__title">Вики · {{ projectName }}</h1>
        <span class="home__subtitle">Процессы, стенды, особенности фич и договорённости команды тестирования. {{ pagesLabel(pages.length) }}, {{ authorsLabel(authorsCount) }}.</span>
      </span>
      <button v-if="canWrite" class="btn home__btn" type="button" @click="$emit('create-page', { sectionId: null })"><TemplateIcon/>Шаблоны</button>
      <button v-if="canWrite" class="btn-primary home__btn" type="button" @click="$emit('create-page', { sectionId: null })"><PlusIcon/>Новая страница</button>
    </header>

    <section v-if="pinned.length" class="block">
      <h2 class="block__title">Закреплённые</h2>
      <div class="pinned">
        <RouterLink v-for="page in pinned" :key="page.id" class="card" :to="pageRoute(page)">
          <span class="card__top">
            <span class="card__icon"><FileIcon/></span>
            <span class="card__section">{{ sectionName(page) }}</span>
            <PinIcon class="card__pin"/>
          </span>
          <span class="card__title">{{ page.title }}</span>
          <span v-if="page.excerpt" class="card__excerpt">{{ page.excerpt }}</span>
          <span class="card__foot">
            <UserAvatar v-if="page.editedBy" :user="page.editedBy" :size="24"/>
            обновлено {{ timeAgo(page.editedAt) }}
            <span class="card__spacer"></span>
            <WikiStatusChip :status="page.status" small/>
          </span>
        </RouterLink>
      </div>
    </section>

    <div class="columns">
      <section class="recent">
        <div class="recent__head">
          <h2 class="block__title recent__title">Недавние изменения</h2>
          <button
              v-for="(label, value) in RECENT_FILTERS"
              :key="value"
              class="recent__chip"
              :class="{ 'recent__chip--active': recentFilter === value }"
              type="button"
              @click="recentFilter = value"
          >
            {{ label }}
          </button>
        </div>
        <RouterLink v-for="page in recent" :key="page.id" class="recent__row" :to="pageRoute(page)">
          <FileIcon class="recent__icon"/>
          <span class="recent__text">
            <span class="recent__name">{{ page.title }}</span>
            <span class="recent__what">{{ changeLine(page) }}</span>
          </span>
          <span class="recent__when">{{ timeAgo(page.editedAt) }}<UserAvatar v-if="page.editedBy" :user="page.editedBy" :size="24"/></span>
        </RouterLink>
        <p v-if="!recent.length" class="recent__empty">{{ recentFilter === 'mine' ? 'Вы пока ничего не меняли' : 'Страниц пока нет' }}</p>
      </section>

      <aside class="side">
        <section class="review">
          <span class="review__head">
            <h2 class="block__title">Требуют проверки</h2>
            <span v-if="toReview.length" class="review__count">{{ pagesLabel(toReview.length) }}</span>
          </span>
          <RouterLink v-for="page in toReview" :key="page.id" class="review__row" :to="pageRoute(page)">
            <WarningIcon v-if="page.status === 'outdated'" class="review__icon review__icon--outdated"/>
            <ClockIcon v-else class="review__icon review__icon--review"/>
            <span class="review__text">
              <span class="review__name">{{ page.title }}</span>
              <span class="review__why">{{ reviewLine(page) }}</span>
            </span>
            <UserAvatar v-if="page.owner" :user="page.owner" :size="24"/>
          </RouterLink>
          <p v-if="!toReview.length" class="review__empty">Все опубликованные страницы актуальны</p>
        </section>

        <section class="templates">
          <h2 class="block__title">Создать по шаблону</h2>
          <button
              v-for="template in templates.slice(0, TEMPLATES_SHOWN)"
              :key="template.id"
              class="templates__item"
              type="button"
              :disabled="!canWrite"
              @click="$emit('create-page', { sectionId: null, templateId: template.id })"
          >
            <WikiTemplateIcon :icon="template.icon"/>
            <span class="templates__name">{{ template.name }}</span>
            <span class="templates__count" :title="usageLabel(template.usageCount)">{{ template.usageCount }}</span>
          </button>
          <p v-if="!templates.length" class="templates__empty">
            Шаблонов пока нет. Лид проекта может сделать шаблон из любой страницы: «⋯» на странице → «Сделать шаблоном».
          </p>
        </section>
      </aside>
    </div>
  </div>
</template>

<script>
import {mapState} from "pinia";
import {useAuthStore} from "@/stores/auth";
import {useWikiTreeStore} from "@/stores/wikiTree";
import {dayMonthShort, timeAgo} from "@/utils/date";
import {shortName} from "@/utils/user";
import {authorsLabel, needsReview, pagesLabel, usageLabel} from "@/utils/wiki";
import UserAvatar from "@/components/UserAvatar.vue";
import WikiStatusChip from "@/components/wiki/WikiStatusChip.vue";
import WikiTemplateIcon from "@/components/wiki/WikiTemplateIcon.vue";
import ClockIcon from "@/components/Icons/ClockIcon.vue";
import FileIcon from "@/components/Icons/FileIcon.vue";
import PinIcon from "@/components/Icons/PinIcon.vue";
import PlusIcon from "@/components/Icons/PlusIcon.vue";
import TemplateIcon from "@/components/Icons/TemplateIcon.vue";
import WarningIcon from "@/components/Icons/WarningIcon.vue";

const RECENT_FILTERS = Object.freeze({ all: 'Все', mine: 'Мои' })
const RECENT_LIMIT = 6
const TEMPLATES_SHOWN = 5

/** Главная вики (макет N1): закреплённые страницы, недавние изменения и страницы, которые пора проверить */
export default {
  name: 'WikiHome',
  components: {UserAvatar, WikiStatusChip, WikiTemplateIcon, ClockIcon, FileIcon, PinIcon, PlusIcon, TemplateIcon, WarningIcon},
  emits: ['create-page'],

  props: {
    projectKey: { type: String, required: true },
    projectName: { type: String, required: true },
    canWrite: { type: Boolean, default: false },
  },

  data() {
    return { recentFilter: 'all', RECENT_FILTERS, TEMPLATES_SHOWN }
  },

  computed: {
    ...mapState(useAuthStore, ['user']),
    ...mapState(useWikiTreeStore, ['sections', 'pages', 'templates']),

    // Авторы — все, кто владеет страницами или менял их
    authorsCount() {
      return new Set(this.pages.flatMap((page) => [page.owner?.id, page.editedBy?.id]).filter(Boolean)).size
    },

    pinned() {
      return this.pages.filter((page) => page.pinnedAt).sort((a, b) => new Date(a.pinnedAt) - new Date(b.pinnedAt))
    },

    recent() {
      const pages = this.recentFilter === 'mine' ? this.pages.filter((page) => page.editedBy?.id === this.user.id) : this.pages
      return [...pages].sort((a, b) => new Date(b.editedAt) - new Date(a.editedAt)).slice(0, RECENT_LIMIT)
    },

    // Сначала устаревшие, потом — у кого срок проверки прошёл раньше
    toReview() {
      return this.pages.filter(needsReview).sort((a, b) =>
          (b.status === 'outdated') - (a.status === 'outdated') || new Date(a.reviewDueAt) - new Date(b.reviewDueAt))
    },
  },

  methods: {
    authorsLabel,
    pagesLabel,
    timeAgo,
    usageLabel,

    pageRoute(page) {
      return { name: 'wiki-page', params: { key: this.projectKey, page: page.id } }
    },

    sectionName(page) {
      return this.sections.find((section) => section.id === page.sectionId)?.name ?? 'Вики'
    },

    // «Фичи · Валерий К. · Добавил раздел про отрицательные суммы» — что написали при публикации
    changeLine(page) {
      const parts = [this.sectionName(page)]
      if (page.editedBy) parts.push(shortName(page.editedBy))
      parts.push(page.changeNote ?? (page.version ? `версия ${page.version}` : 'черновик'))
      return parts.join(' · ')
    },

    reviewLine(page) {
      const why = page.status === 'outdated' ? `устарело · ${page.outdatedReason}` : `проверка была нужна ${dayMonthShort(page.reviewDueAt)}`
      return page.owner?.id === this.user.id ? `${why} · вы владелец` : why
    },
  },
}
</script>

<style scoped>
/* Размеры и цвета — из макета N1 */
.home {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 26px;
  min-width: 0;
  padding: 28px 40px 40px;
  overflow-y: auto;
}

.home__head {
  display: flex;
  align-items: flex-end;
  gap: 16px;
}

.home__titles {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.home__title {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -.015em;
}

.home__subtitle {
  font-size: var(--text-xs);
  color: var(--fg-muted);
}

.home__btn {
  height: 34px;
  font-size: var(--text-xs);
}

.block__title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 600;
}

.block {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.pinned {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  padding: 16px 18px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  color: var(--fg);
  text-decoration: none;
}

.card:hover {
  border-color: var(--border-dashed);
  color: var(--fg);
}

.card__top {
  display: flex;
  align-items: center;
  gap: 8px;
}

.card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 7px;
  background: var(--bg-code);
  color: var(--fg-secondary);
}

.card__icon svg {
  width: 16px;
  height: 16px;
}

.card__section {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 12px;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--fg-icon);
}

.card__pin {
  width: 15px;
  height: 15px;
  color: var(--st-draft);
}

.card__title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
}

.card__excerpt {
  display: -webkit-box;
  overflow: hidden;
  font-size: 13px;
  line-height: 1.5;
  color: var(--fg-secondary);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.card__foot {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  font-size: 12px;
  color: var(--fg-icon);
}

.card__spacer {
  flex: 1;
}

.columns {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 420px;
  gap: 32px;
  align-items: start;
}

.recent {
  display: flex;
  flex-direction: column;
}

.recent__head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 10px;
}

.recent__title {
  flex: 1;
}

.recent__chip {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 10px;
  border: 0;
  border-radius: 13px;
  background: var(--bg);
  box-shadow: inset 0 0 0 1px var(--border);
  font: inherit;
  font-size: 12.5px;
  color: var(--fg-label);
  cursor: pointer;
}

.recent__chip--active {
  background: var(--brand-soft);
  box-shadow: none;
  font-weight: 500;
  color: var(--brand-fill);
}

.recent__row {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding: 11px 0;
  border-top: 1px solid var(--border-faint);
  color: var(--fg);
  text-decoration: none;
}

.recent__row:hover .recent__name {
  color: var(--brand-fill);
}

.recent__icon {
  width: 17px;
  height: 17px;
  color: var(--fg-icon);
}

.recent__text,
.review__text {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.recent__name,
.review__name {
  overflow: hidden;
  font-size: var(--text-sm);
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.recent__what {
  overflow: hidden;
  font-size: 12.5px;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--fg-muted);
}

.recent__when {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  white-space: nowrap;
  color: var(--fg-icon);
}

.recent__empty,
.review__empty {
  margin: 0;
  padding: 11px 0;
  border-top: 1px solid var(--border-faint);
  font-size: var(--text-xs);
  color: var(--fg-muted);
}

.side {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.review {
  display: flex;
  flex-direction: column;
  padding: 16px 18px 6px;
  border: 1px solid var(--wiki-warning-line);
  border-radius: 8px;
  background: var(--wiki-warning-bg);
}

.review__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding-bottom: 6px;
}

.review__count {
  font-size: 12.5px;
  color: var(--run-blocked-fg);
}

.review__row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  border-top: 1px solid var(--border-faint);
  color: var(--fg);
  text-decoration: none;
}

.review__row:hover .review__name {
  color: var(--brand-fill);
}

.review__icon {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
}

.review__icon--outdated { color: var(--run-failed); }
.review__icon--review { color: var(--run-blocked); }

.review__text {
  flex: 1;
  gap: 2px;
}

.review__name {
  font-size: var(--text-xs);
}

.review__why {
  overflow: hidden;
  font-size: 12px;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--fg-muted);
}

.review__empty {
  border-top: 0;
}

/* «Создать по шаблону» — как в макете N1 */
.templates {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.templates__item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--bg);
  font: inherit;
  text-align: left;
  color: var(--fg);
  cursor: pointer;
}

.templates__item:hover:not(:disabled) {
  border-color: var(--brand-line);
  background: var(--wiki-info-bg);
}

.templates__item:disabled {
  cursor: default;
}

.templates__item svg {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  color: var(--fg-secondary);
}

.templates__name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: var(--text-xs);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.templates__count {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--st-draft);
}

.templates__empty {
  margin: 0;
  font-size: var(--text-xs);
  line-height: 1.5;
  color: var(--fg-muted);
}
</style>
