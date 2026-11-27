<template>
  <div class="comments">
    <ol v-if="timeline.length" class="comments__list">
      <template v-for="item in timeline" :key="item.key">
        <li v-if="item.isEvent" class="event">
          <span class="event__dot" aria-hidden="true"></span>{{ item.text }}<span class="event__date">· {{ dateTimeShort(item.createdAt) }}</span>
        </li>
        <li v-else class="comment">
          <UserAvatar :user="authorOf(item)" :size="28"/>
          <div class="comment__body">
            <div class="comment__head">
              <span class="comment__author">{{ fullName(authorOf(item)) }}</span>
              <span class="comment__date">
                {{ dateTimeShort(item.createdAt) }}<template v-if="item.edited"> · изменён</template>
              </span>
              <span class="comment__spacer"></span>
              <template v-if="editingId !== item.id">
                <button v-if="isMine(item) && canComment" class="link-btn" type="button" @click="startEdit(item)">Изменить</button>
                <button
                    v-if="(isMine(item) && canComment) || canModerate"
                    class="link-btn link-btn--danger"
                    type="button"
                    @click="removing = item"
                >
                  Удалить
                </button>
              </template>
            </div>

            <form v-if="editingId === item.id" class="composer" @submit.prevent="saveEdit(item)">
              <MentionTextarea
                  v-model="editText"
                  :members="members"
                  class="field composer__input"
                  @keydown.ctrl.enter="saveEdit(item)"
                  @keydown.meta.enter="saveEdit(item)"
                  @keydown.esc="editingId = null"
              />
              <div class="composer__actions">
                <button class="btn-primary btn-sm" type="submit" :disabled="isBusy || !editText.trim()">Сохранить</button>
                <button class="btn btn-sm" type="button" @click="editingId = null">Отмена</button>
              </div>
            </form>
            <MarkdownText v-else class="comment__text" :text="item.body" mentions/>
          </div>
        </li>
      </template>
    </ol>

    <p v-else-if="isLoaded" class="comments__empty">{{ emptyText }}{{ canComment ? ' — задайте вопрос или оставьте замечание' : '' }}</p>

    <form v-if="canComment" class="composer" @submit.prevent="send">
      <MentionTextarea
          v-model="draft"
          :members="members"
          class="field composer__input"
          placeholder="Написать комментарий… Ctrl+Enter — отправить"
          @keydown.ctrl.enter="send"
          @keydown.meta.enter="send"
      />
      <div class="composer__actions">
        <button class="btn-primary btn-sm" type="submit" :disabled="isBusy || !draft.trim()">Отправить</button>
        <span class="composer__hint">Можно оформлять в Markdown{{ members.length ? ', @ник — упомянуть участника' : '' }}</span>
      </div>
    </form>

    <ConfirmModal
        v-if="removing"
        title="Удалить комментарий?"
        confirm-label="Удалить"
        danger
        :busy="isBusy"
        @confirm="remove"
        @close="removing = null"
    >
      <p>Комментарий удалится без возможности восстановления.</p>
    </ConfirmModal>
  </div>
</template>

<script>
import {getErrorMessage} from "@/api/http";
import {TOAST} from "@/utils/consts";
import {fullName} from "@/utils/user";
import {dateTimeShort} from "@/utils/date";
import UserAvatar from "@/components/UserAvatar.vue";
import MarkdownText from "@/components/MarkdownText.vue";
import MentionTextarea from "@/components/MentionTextarea.vue";
import ConfirmModal from "@/components/ConfirmModal.vue";

// Автор удалён из системы (сейчас так не бывает: пользователей только блокируют) — показываем заглушку
const UNKNOWN_AUTHOR = { email: 'Пользователь удалён' }

/**
 * Комментарии к сценарию или дефекту: пишут все участники проекта, правят своё, удаляют своё (лид и админ — любое).
 * api: { list(), add(body), edit(id, body), remove(id) }; events — события между комментариями по времени
 * (у дефекта — смены статуса): [{ id, createdAt, text }]
 */
export default {
  name: 'CommentThread',
  components: {UserAvatar, MarkdownText, MentionTextarea, ConfirmModal},
  emits: ['count'],

  props: {
    api: { type: Object, required: true },
    me: { type: Object, required: true },
    canComment: { type: Boolean, default: false },
    canModerate: { type: Boolean, default: false },
    events: { type: Array, default: () => [] },
    emptyText: { type: String, default: 'Обсуждения пока нет' },
    /** Участники проекта [{ user, role }] — кого можно упомянуть через @ник */
    members: { type: Array, default: () => [] },
  },

  data() {
    return { comments: [], isLoaded: false, draft: '', editingId: null, editText: '', removing: null, isBusy: false }
  },

  computed: {
    // Комментарии и события вперемешку по времени
    timeline() {
      return [
        ...this.comments.map((comment) => ({ ...comment, key: `c${comment.id}` })),
        ...this.events.map((event) => ({ ...event, key: `e${event.id}`, isEvent: true })),
      ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    },
  },

  created() {
    this.load()
  },

  methods: {
    fullName,
    dateTimeShort,

    authorOf(comment) {
      return comment.author ?? UNKNOWN_AUTHOR
    },

    isMine(comment) {
      return comment.author?.id === this.me.id
    },

    async load() {
      try {
        this.comments = await this.api.list()
        this.isLoaded = true
        this.$emit('count', this.comments.length)
      } catch (error) {
        this.$toast.error(TOAST.TITLES.COMMENTS.LOAD_ERROR, getErrorMessage(error))
      }
    },

    async run(action) {
      this.isBusy = true
      try {
        await action()
        return true
      } catch (error) {
        this.$toast.error(TOAST.TITLES.COMMENTS.ACTION_ERROR, getErrorMessage(error))
        return false
      } finally {
        this.isBusy = false
      }
    },

    async send() {
      if (!this.draft.trim() || this.isBusy) return
      await this.run(async () => {
        this.comments.push(await this.api.add(this.draft))
        this.draft = ''
        this.$emit('count', this.comments.length)
      })
    },

    startEdit(comment) {
      this.editingId = comment.id
      this.editText = comment.body
    },

    async saveEdit(comment) {
      if (!this.editText.trim() || this.isBusy) return
      await this.run(async () => {
        const saved = await this.api.edit(comment.id, this.editText)
        this.comments = this.comments.map((item) => (item.id === saved.id ? saved : item))
        this.editingId = null
      })
    },

    async remove() {
      const id = this.removing.id
      const done = await this.run(() => this.api.remove(id))
      if (!done) return
      this.comments = this.comments.filter((comment) => comment.id !== id)
      this.removing = null
      this.$emit('count', this.comments.length)
    },
  },
}
</script>

<style scoped>
.comments {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 820px;
}

.comments__list {
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.comment {
  display: flex;
  gap: 12px;
}

.comment__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.comment__head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  font-size: var(--text-xs);
}

.comment__head .link-btn {
  font-size: var(--text-xs);
}

.comment__author {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.comment__date {
  color: var(--fg-muted);
}

.comment__spacer {
  flex: 1;
}

.comment__text {
  font-size: var(--text-ui);
  line-height: var(--leading-text);
  color: var(--fg-strong-2);
}

/* Событие в ленте: «Мария П. сменила статус на …» */
.event {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-left: 7px;
  font-size: 12.5px;
  color: var(--fg-muted);
}

.event__dot {
  flex-shrink: 0;
  width: 12px;
  height: 12px;
  margin-right: 9px;
  border: 1.5px solid var(--st-idle-dot);
  border-radius: var(--r-pill);
  background: var(--bg);
}

.event__date {
  color: var(--fg-icon);
}

.comments__empty {
  margin: 0;
  color: var(--fg-muted);
}

.composer {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.composer__input {
  min-height: 80px;
  font-size: var(--text-ui);
  field-sizing: content;
}

.composer__actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.composer__hint {
  font-size: var(--text-xs);
  color: var(--fg-muted);
}
</style>
