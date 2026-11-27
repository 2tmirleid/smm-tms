<template>
  <div class="notes">
    <input ref="imageInput" type="file" accept="image/*" hidden @change="onImagePicked">
    <aside class="notes-nav">
      <h3>Мои заметки</h3>
      <small><LockIcon /> видите только вы · {{ projectKey }}</small>
      <button
        v-for="v in views"
        :key="v[0]"
        :class="{ active: filter === v[0] }"
        @click="choose(v[0])"
      >
        <component :is="v[0] === 'all' ? PencilIcon : v[0] === 'pinned' ? PinIcon : TaskListIcon" />{{ v[1] }} <span>{{ count(v[0]) }}</span>
      </button>
      <h5>ПАПКИ <button aria-label="Создать папку" @click="addFolder"><PlusIcon /></button></h5>
      <button
        v-for="f in folders"
        :key="f"
        :class="{ active: filter === 'folder:' + f }"
        @click="choose('folder:' + f)"
      >
        <FolderIcon />{{ f }}
        <span>{{
          items.filter((n) => !n.trashed && n.folder === f).length
        }}</span>
      </button>
      <div v-if="filter.startsWith('folder:')">
        <button @click="manageFolder(false)">Переименовать папку</button
        ><button @click="manageFolder(true)">Удалить папку</button>
      </div>
      <h5>ТЕГИ</h5>
      <button v-for="t in tags" :key="t" @click="choose('tag:' + t)">
        <i class="tag-dot" />#{{ t }}
      </button>
      <button class="trash" @click="choose('trash')">
        <TrashIcon />Корзина <span>{{ count("trash") }}</span>
      </button>
    </aside>
    <div v-if="filter !== 'tasks'" class="notes-list">
      <header>
        <div class="list-heading"><FolderIcon /><strong>{{ filter.startsWith('folder:') ? filter.slice(7) : filter.startsWith('tag:') ? '#' + filter.slice(4) : views.find(v => v[0] === filter)?.[1] || 'Корзина' }}</strong><small>{{ filtered.length }}</small><button class="btn create-note" aria-label="Создать заметку" @click="create"><PencilIcon /></button></div>
        <SearchInput v-model="search" small placeholder="Поиск по заметкам" />
      </header>
      <template v-for="(n, index) in filtered" :key="n.id">
        <div v-if="index === 0 || n.pinned !== filtered[index - 1].pinned || (!n.pinned && new Date(n.updatedAt).getMonth() !== new Date(filtered[index - 1].updatedAt).getMonth())" class="list-group">{{ n.pinned ? 'Закреплённые' : new Date(n.updatedAt).toLocaleDateString('ru', { month: 'long', year: 'numeric' }) }}</div>
        <button class="note-row" :class="{ active: current?.id === n.id }" @click="open(n)">
          <b>{{ n.title }}<PinIcon v-if="n.pinned" /></b>
          <span class="note-preview"><time>{{ new Date(n.updatedAt).toLocaleDateString('ru', { day: 'numeric', month: 'short' }) }}</time> {{ text(n.content).slice(0, 100) }}</span>
          <span class="row-tags"><span v-for="t in n.tags" :key="t" class="tag-chip" :data-tag="t">#{{ t }}</span><small v-if="tasks(n).length"><TaskListIcon />{{ tasks(n).filter(t => t.node.attrs?.checked).length }} из {{ tasks(n).length }}</small></span>
        </button>
      </template>
      <p v-if="!filtered.length" class="notes-list-empty">Нет заметок</p>
    </div>
    <main v-if="filter === 'tasks'" class="tasks">
      <div class="tasks-heading"><div><h2>Открытые задачи</h2>
      <p>
        Все чек-боксы из ваших заметок в этом проекте. Отметили здесь —
        отметится и в заметке.
      </p>
      </div><div class="task-controls">
        <button
          :class="{ active: groupBy === 'note' }"
          @click="groupBy = 'note'"
        >
          По заметкам</button
        ><button
          :class="{ active: groupBy === 'due' }"
          @click="groupBy = 'due'"
        >
          По сроку</button
        ><label
          ><input v-model="completed" type="checkbox" /> Показать
          закрытые</label
        >
      </div>
      </div><form @submit.prevent="quickAdd"><PlusIcon />
        <input
          v-model="quick"
          placeholder="Быстрая задача — попадёт в заметку «Входящие»"
          aria-label="Быстрая задача"
        /><button class="btn btn-sm" :disabled="mutationBusy || !quick.trim()">Добавить</button>
      </form>
      <section v-for="g in groups" :key="g.key" class="task-group">
        <header><PencilIcon /><strong>{{ g.name }}</strong><small>{{ g.tasks[0]?.note.folder || 'без папки' }}</small><span class="group-count">{{ g.tasks.filter(t => !t.node.attrs?.checked).length }} открыто</span><button class="group-open" @click="open(g.tasks[0].note); filter = 'all'">Открыть заметку</button></header>
        <div
          v-for="t in g.tasks"
          :key="t.note.id + ':' + t.index"
          class="task-row"
        >
          <input
            type="checkbox"
            :disabled="mutationBusy"
            :checked="t.node.attrs?.checked"
            @change="changeTask(t, 'checked', $event.target.checked)"
          /><span :class="{ done: t.node.attrs?.checked }"
            ><WikiContent
              :project-key="projectKey"
              :doc="{
                type: 'doc',
                content: t.node.content.filter(
                  (node) => node.type !== 'taskList',
                ),
              }" /></span
          ><input
            type="date"
            :value="t.node.attrs?.dueDate || ''"
            aria-label="Срок задачи"
            @change="changeTask(t, 'dueDate', $event.target.value || null)"
          /><button
            class="btn btn-sm"
            @click="
              open(t.note);
              filter = 'all';
            "
          >
            Открыть заметку
          </button>
        </div>
      </section>
      <p v-if="!groups.length">Задач нет</p>
    </main>
    <main v-else-if="current" class="note-main">
      <div class="note-bar">
        <WikiToolbar
          v-if="editor"
          :editor="editor"
          @tms="(type) => (picker = type)"
          @link="link"
          @image="image"
        /><span>{{ status }}</span
><DropdownMenu align="right"><template #trigger="{ toggle, open }"><button class="btn note-actions" aria-label="Действия с заметкой" :aria-expanded="open" @click="toggle"><MoreIcon /></button></template><button class="dropdown__item" @click="set('pinned', !current.pinned)"><PinIcon />{{ current.pinned ? 'Открепить' : 'Закрепить' }}</button><button class="dropdown__item" @click="set('trashed', !current.trashed)"><TrashIcon />{{ current.trashed ? 'Восстановить' : 'В корзину' }}</button><button v-if="current.trashed" class="dropdown__item" @click="remove">Удалить навсегда</button></DropdownMenu>
      </div>
      <div class="note-body">
        <article>
          <small>{{ current.folder || "Без папки" }} · только вы</small
          ><textarea
            v-model="current.title"
            :disabled="mutationBusy"
            class="note-title"
            rows="1"
            aria-label="Название заметки"
            maxlength="255"
            placeholder="Название заметки"
            @input="schedule"
          ></textarea>
          <div class="note-tags">
            <span v-for="t in current.tags" :key="t"
              ><button
                @click="
                  set(
                    'tags',
                    current.tags.filter((x) => x !== t),
                  )
                "
              >
                #{{ t }} <XIcon />
              </button></span
            ><button @click="addTag"><PlusIcon /> тег</button>
          </div>
          <EditorContent v-if="editor" class="wiki-doc" :editor="editor" />
        </article>
        <aside class="note-info">
          <label
            >Папка<SelectField :model-value="current.folder || ''" :options="[{ value: '', label: 'Без папки' }, ...folders.map(f => ({ value: f, label: f }))]" small @update:model-value="set('folder', $event || null)" /></label
          >
          <h4>В этой заметке · {{ links.length }}</h4>
          <div v-for="(l, i) in links" :key="i">
            {{ l.type }} ·
            {{
              Object.values(l.attrs || {})
                .filter(Boolean)
                .join(" · ")
            }}
          </div>
          <h4>Задачи</h4>
          <p>
            {{ currentTasks.filter((t) => t.node.attrs?.checked).length }} из
            {{ currentTasks.length }}
          </p>
          <div v-for="t in currentTasks" :key="t.index" class="info-task">
            <span>{{ text(t.node).slice(0, 50) }}</span
            ><input
              type="date"
              :value="t.node.attrs?.dueDate || ''"
              aria-label="Срок задачи"
              @change="changeTask(t, 'dueDate', $event.target.value || null)"
            />
          </div>
          <small>Незакрытые задачи попадают в «Открытые задачи» слева</small>
        </aside>
      </div>
    </main>
    <main v-else class="empty">Выберите заметку или создайте новую</main>
    <div v-if="error" role="alert" class="notes-error">
      {{ error }} <button class="btn btn-sm" @click="flush">Повторить сохранение</button>
    </div>
    <NamePromptModal
      v-if="nameDialog"
      :title="nameDialog.title"
      :initial="nameDialog.initial"
      :maxlength="nameDialog.maxlength"
      @submit="finishDialog"
      @close="finishDialog(null)"
    />
    <ConfirmModal
      v-if="confirmDialog"
      :title="confirmDialog.title"
      confirm-label="Подтвердить"
      danger
      @confirm="finishDialog(true)"
      @close="finishDialog(false)"
      ><p>{{ confirmDialog.title }}</p></ConfirmModal
    >
    <TmsPickerModal
      v-if="picker"
      :type="picker"
      :project-key="projectKey"
      @close="picker = null"
      @pick="insert"
    />
  </div>
</template>
<script setup>
import {
  ref,
  shallowRef,
  computed,
  watch,
  onBeforeUnmount,
  provide,
} from "vue";
import {
  useRoute,
  useRouter,
  onBeforeRouteLeave,
  onBeforeRouteUpdate,
} from "vue-router";
import { Editor, EditorContent } from "@tiptap/vue-3";
import { Extension } from "@tiptap/core";
import { api, assetUrl, getErrorMessage } from "@/api/http";
import { toaster } from "@/shared/toaster";
import { wikiExtensions } from "@/components/wiki/editor/extensions";
import NamePromptModal from "@/components/NamePromptModal.vue";
import ConfirmModal from "@/components/ConfirmModal.vue";
import WikiContent from "@/components/wiki/WikiContent.vue";
import WikiToolbar from "@/components/wiki/editor/WikiToolbar.vue";
import TmsPickerModal from "@/components/wiki/editor/TmsPickerModal.vue";

import LockIcon from "@/components/Icons/LockIcon.vue";
import PencilIcon from "@/components/Icons/PencilIcon.vue";
import PinIcon from "@/components/Icons/PinIcon.vue";
import TaskListIcon from "@/components/Icons/TaskListIcon.vue";
import FolderIcon from "@/components/Icons/FolderIcon.vue";
import PlusIcon from "@/components/Icons/PlusIcon.vue";
import TrashIcon from "@/components/Icons/TrashIcon.vue";
import MoreIcon from "@/components/Icons/MoreIcon.vue";
import SortIcon from "@/components/Icons/SortIcon.vue";
import XIcon from "@/components/Icons/XIcon.vue";
import SearchInput from "@/components/SearchInput.vue";
import DropdownMenu from "@/components/DropdownMenu.vue";
import SelectField from "@/components/SelectField.vue";

function reportError(cause) {
  error.value = getErrorMessage(cause);
  toaster.error("Не удалось выполнить действие", error.value);
}
const imageInput = ref(null);
const attachments = ref([]);
const mutationBusy = ref(false);
const nameDialog = ref(null);
const confirmDialog = ref(null);
let resolveDialog;
function askName(title, initial = "", maxlength = 255) {
  nameDialog.value = { title, initial, maxlength };
  return new Promise((resolve) => {
    resolveDialog = resolve;
  });
}
function askConfirm(title) {
  confirmDialog.value = { title };
  return new Promise((resolve) => {
    resolveDialog = resolve;
  });
}
function finishDialog(value) {
  nameDialog.value = null;
  confirmDialog.value = null;
  resolveDialog?.(value);
  resolveDialog = null;
}
const props = defineProps({ projectKey: String }),
  route = useRoute(),
  router = useRouter();
const items = ref([]),
  current = ref(null),
  editor = shallowRef(null),
  filter = ref("all"),
  search = ref(""),
  error = ref(""),
  status = ref(""),
  quick = ref(""),
  completed = ref(false),
  groupBy = ref("note"),
  picker = ref(null),
  extraFolders = ref([]);
const views = [
  ["all", "Все заметки"],
  ["pinned", "Закреплённые"],
  ["tasks", "Открытые задачи"],
];
let timer,
  queue = Promise.resolve(),
  dirty = false;
const base = () => `/projects/${props.projectKey}/notes`;
provide("wikiContext", {
  get projectKey() {
    return props.projectKey;
  },
  canOpenTms: true,
  attachmentUrl(id) {
    const attachment = attachments.value.find((file) => file.id === id);
    return attachment ? assetUrl(attachment.url) : (typeof id === "string" && id.startsWith("https://") ? id : null);
  },
});
const folders = computed(() => [
  ...new Set([
    ...extraFolders.value,
    ...items.value.map((n) => n.folder).filter(Boolean),
  ]),
]);
const tags = computed(() => [
  ...new Set(items.value.filter((n) => !n.trashed).flatMap((n) => n.tags)),
]);
function text(n) {
  return n?.text || n?.content?.map(text).join(" ") || "";
}
function nodes(doc, predicate, out = []) {
  if (predicate(doc)) out.push(doc);
  doc?.content?.forEach((n) => nodes(n, predicate, out));
  return out;
}
function tasks(note) {
  return nodes(note.content, (n) => n?.type === "taskItem").map(
    (node, index) => ({ node, index, note }),
  );
}
const allTasks = computed(() =>
  items.value.filter((n) => !n.trashed).flatMap(tasks),
);
const currentTasks = computed(() =>
  current.value ? tasks(current.value) : [],
);
const links = computed(() =>
  nodes(current.value?.content, (n) => n?.type?.startsWith("tms")),
);
function count(v) {
  return v === "tasks"
    ? allTasks.value.filter((t) => !t.node.attrs?.checked).length
    : items.value.filter((n) =>
        v === "trash" ? n.trashed : !n.trashed && (v !== "pinned" || n.pinned),
      ).length;
}
const filtered = computed(() =>
  items.value
    .filter(
      (n) =>
        (filter.value === "trash" ? n.trashed : !n.trashed) &&
        (filter.value !== "pinned" || n.pinned) &&
        (!filter.value.startsWith("folder:") ||
          n.folder === filter.value.slice(7)) &&
        (!filter.value.startsWith("tag:") ||
          n.tags.includes(filter.value.slice(4))) &&
        `${n.title} ${text(n.content)}`
          .toLowerCase()
          .includes(search.value.toLowerCase()),
    )
    .sort((a, b) => Number(b.pinned) - Number(a.pinned)),
);
const groups = computed(() => {
  const grouped = new Map();
  for (const task of allTasks.value.filter(
    (task) => completed.value || !task.node.attrs?.checked,
  )) {
    const key =
      groupBy.value === "note"
        ? String(task.note.id)
        : task.node.attrs?.dueDate || "Без срока";
    if (!grouped.has(key)) {
      grouped.set(key, {
        key,
        name: groupBy.value === "note" ? task.note.title : key,
        tasks: [],
      });
    }
    grouped.get(key).tasks.push(task);
  }
  return [...grouped.values()].sort((a, b) =>
    groupBy.value === "due" ? a.key.localeCompare(b.key) : 0,
  );
});
function schedule() {
  dirty = true;
  status.value = "Сохранение…";
  clearTimeout(timer);
  timer = setTimeout(() => flush().catch(() => {}), 700);
}
// Drain edits made while an earlier request was pending before changing selection.
async function flush() {
  do {
    await savePending();
  } while (dirty);
}
async function savePending() {
  clearTimeout(timer);
  if (!dirty || !current.value) return queue;
  const note = current.value;
  const endpoint = `${base()}/${note.id}`;
  const payload = JSON.parse(
    JSON.stringify({
      title: note.title,
      content: note.content,
      folder: note.folder,
      tags: note.tags,
      pinned: note.pinned,
      trashed: note.trashed,
    }),
  );
  dirty = false;
  queue = queue
    .catch(() => {})
    .then(async () => {
      try {
        const { data } = await api.patch(endpoint, {
          ...payload,
          revision: note.revision,
        });
        note.revision = data.revision;
        note.updatedAt = data.updatedAt;
        status.value = dirty ? "Сохранение…" : "Сохранено";
        error.value = "";
      } catch (e) {
        dirty = true;
        reportError(e);
        throw e;
      }
    });
  return queue;
}
async function open(n) {
  if (mutationBusy.value) return;
  try {
    await flush();
    const response = await api.get(`${base()}/${n.id}/attachments`);
    attachments.value = response.data;
    current.value = n;
    editor.value?.destroy();
    const due = Extension.create({
      name: "noteTaskDue",
      addGlobalAttributes() {
        return [
          { types: ["taskItem"], attributes: { dueDate: { default: null } } },
        ];
      },
    });
    editor.value = new Editor({
      extensions: [
        ...wikiExtensions({
          editable: true,
          openLinks: true,
          onSlashSelect: (ed, range, item) => {
            const chain = ed.chain().focus().deleteRange(range);
            if (item.group === "tms") {
              chain.run();
              picker.value = item.type;
            } else if (item.image) {
              chain.run();
              image();
            } else item.run(chain).run();
          },
        }),
        due,
      ],
      editorProps: { handlePaste: handleImageFiles, handleDrop: handleImageFiles },
      content: n.content,
      onUpdate: ({ editor: ed }) => {
        current.value.content = ed.getJSON();
        schedule();
      },
    });
    await router.replace({
      name: "notes",
      params: { key: props.projectKey, note: n.id },
    });
  } catch (e) {
    reportError(e);
  }
}
async function choose(v) {
  if (mutationBusy.value) return;
  try {
    await flush();
    filter.value = v;
  } catch {}
}
async function create() {
  if (mutationBusy.value) return;
  try {
    await flush();
    const { data } = await api.post(base(), {
      title: "Без названия",
      folder: filter.value.startsWith("folder:") ? filter.value.slice(7) : null,
    });
    items.value.unshift(data);
    await open(data);
  } catch (e) {
    reportError(e);
  }
}
function set(k, v) {
  current.value[k] = v;
  schedule();
}
async function addTag() {
  const t = await askName("Новый тег", "", 50);
  if (t?.trim())
    set("tags", [...new Set([...current.value.tags, t.trim().slice(0, 50)])]);
}
async function addFolder() {
  const name = await askName("Название папки");
  if (!name?.trim()) return;
  try {
    await api.post(`${base()}/folders`, { name: name.trim().slice(0, 255) });
    extraFolders.value.push(name.trim());
  } catch (e) {
    reportError(e);
  }
}
async function manageFolder(remove) {
  if (mutationBusy.value) return;
  try {
    await flush();
    const name = filter.value.slice(7);
    const { data } = await api.get(`${base()}/folders`);
    const folder = data.find((folder) => folder.name === name);
    if (!folder) return;
    if (remove) {
      if (!(await askConfirm("Удалить папку? Заметки останутся без папки.")))
        return;
      await api.delete(`${base()}/folders/${folder.id}`);
    } else {
      const newName = await askName("Название папки", name);
      if (!newName?.trim()) return;
      await api.patch(`${base()}/folders/${folder.id}`, {
        name: newName.trim(),
      });
    }
    extraFolders.value = (await api.get(`${base()}/folders`)).data.map(
      (folder) => folder.name,
    );
    const selectedId = current.value?.id;
    items.value = (await api.get(base())).data;
    if (selectedId)
      await open(items.value.find((note) => note.id === selectedId));
    filter.value = "all";
  } catch (e) {
    reportError(e);
  }
}
async function remove() {
  if (mutationBusy.value) return;
  if (!(await askConfirm("Удалить заметку навсегда?"))) return;
  try {
    await flush();
    await api.delete(`${base()}/${current.value.id}`);
    items.value = items.value.filter((n) => n.id !== current.value.id);
    current.value = null;
    editor.value?.destroy();
    editor.value = null;
  } catch (e) {
    reportError(e);
  }
}
async function changeTask(t, k, v) {
  if (mutationBusy.value) return;
  mutationBusy.value = true;
  editor.value?.setEditable(false);
  try {
    await flush();
    const n = items.value.find((n) => n.id === t.note.id);
    const copy = structuredClone(JSON.parse(JSON.stringify(n.content)));
    const node = nodes(copy, (n) => n?.type === "taskItem")[t.index];
    node.attrs = { ...node.attrs, [k]: v };
    const { data } = await api.patch(`${base()}/${n.id}`, {
      content: copy,
      revision: n.revision,
    });
    Object.assign(n, data);
    if (current.value?.id === n.id) {
      current.value = n;
      editor.value?.commands.setContent(copy, { emitUpdate: false });
    }
  } catch (e) {
    reportError(e);
  } finally {
    mutationBusy.value = false;
    editor.value?.setEditable(true);
  }
}
async function quickAdd() {
  if (mutationBusy.value || !quick.value.trim()) return;
  mutationBusy.value = true;
  editor.value?.setEditable(false);
  try {
    await flush();
    let n = items.value.find((n) => n.title === "Входящие" && !n.trashed);
    if (!n) {
      const { data } = await api.post(base(), { title: "Входящие" });
      n = data;
      items.value.unshift(n);
    }
    const content = JSON.parse(JSON.stringify(n.content));
    content.content ??= [];
    content.content.push({
      type: "taskList",
      content: [
        {
          type: "taskItem",
          attrs: { checked: false },
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: quick.value.trim() }],
            },
          ],
        },
      ],
    });
    const { data } = await api.patch(`${base()}/${n.id}`, {
      content,
      revision: n.revision,
    });
    Object.assign(n, data);
    quick.value = "";
    if (current.value?.id === n.id)
      editor.value?.commands.setContent(content, { emitUpdate: false });
  } catch (e) {
    reportError(e);
  } finally {
    mutationBusy.value = false;
    editor.value?.setEditable(true);
  }
}
function insert({ node, attrs }) {
  editor.value.chain().focus().insertContent({ type: node, attrs }).run();
  picker.value = null;
}
async function link() {
  const href = await askName("Адрес ссылки", "", 2000);
  if (href && /^https?:\/\//i.test(href))
    editor.value.chain().focus().setLink({ href }).run();
}
function image() {
  imageInput.value?.click();
}
function onImagePicked(event) {
  const files = [...event.target.files];
  event.target.value = '';
  insertImages(files);
}
function handleImageFiles(view, event) {
  const files = [...(event.clipboardData ?? event.dataTransfer)?.files ?? []].filter(file => file.type.startsWith('image/'));
  if (!files.length) return false;
  event.preventDefault();
  insertImages(files);
  return true;
}
async function insertImages(files) {
  const note = current.value;
  const activeEditor = editor.value;
  if (!note || mutationBusy.value) return;
  mutationBusy.value = true;
  try {
    for (const file of files) {
      const form = new FormData();
      form.append('file', file);
      const {data} = await api.post(`${base()}/${note.id}/attachments`, form);
      if (current.value !== note || editor.value !== activeEditor) return;
      attachments.value.push(data);
      activeEditor.chain().focus().insertContent({type:'wikiImage', attrs:{attachmentId:data.id, alt:data.fileName}}).run();
    }
    await flush();
  } catch (cause) {
    reportError(cause);
  } finally {
    mutationBusy.value = false;
  }
}

watch(
  () => props.projectKey,
  async () => {
    try {
      await flush();
      current.value = null;
      editor.value?.destroy();
      editor.value = null;
      items.value = [];
      extraFolders.value = [];
      const foldersResponse = await api.get(`${base()}/folders`);
      extraFolders.value = foldersResponse.data.map((f) => f.name);
      const { data } = await api.get(base());
      items.value = data;
      const n = data.find((n) => String(n.id) === String(route.params.note));
      if (n) await open(n);
    } catch (e) {
      reportError(e);
    }
  },
  { immediate: true },
);
onBeforeRouteUpdate(async (to, from) => {
  if (mutationBusy.value) return false;
  if (to.params.key === from.params.key) return true;
  try {
    await flush();
    return true;
  } catch {
    return false;
  }
});
function warnUnsaved(event) {
  if (dirty || status.value === "Сохранение…") {
    event.preventDefault();
    event.returnValue = "";
  }
}
window.addEventListener("beforeunload", warnUnsaved);
onBeforeRouteLeave(async () => {
  if (mutationBusy.value) return false;
  try {
    await flush();
    return true;
  } catch {
    return false;
  }
});
onBeforeUnmount(() => {
  window.removeEventListener("beforeunload", warnUnsaved);
  finishDialog(null);
  clearTimeout(timer);
  editor.value?.destroy();
});
</script>
<style scoped>
.notes {
  display: flex;
  height: 100%;
  min-height: 0;
  position: relative;
  font: inherit;
  --notes-accent: #4652b8;
  --notes-selected: #eceefb;
  color: var(--fg);
  background: var(--bg);
}

.notes-nav button,
.note-row,
.note-tags button,
.task-controls button,
.group-open {
  cursor: pointer;
  border: 0;
  background: transparent;
  color: inherit;
  padding: 7px 10px;
  border-radius: 6px;
  text-align: left;
}

.notes-nav button:hover,
.note-row:hover,
.task-controls .active,
.notes-nav .active,
.note-row.active {
  background: #eceefb;
  color: #4652b8;
}

.notes input[type="date"],
.tasks form input {
  border: 1px solid #dedee2;
  border-radius: 6px;
  padding: 7px;
  font: inherit;
  max-width: 100%;
}

.notes-nav {
  flex-shrink: 0;
  background: #fafafb;
  border-right: 1px solid #e5e5e8;
  padding: 18px 12px;
  display: flex;
  flex-direction: column;
  overflow: auto;
  width: 236px;
  gap: 2px;
}

.notes-nav h3 {
  font-size: 17px;
  font-weight: 600;
  letter-spacing: -.01em;
  margin: 0 6px 4px;
}

.notes small,
.tasks > p,
.note-info p {
  color: #74747c;
  font-size: 12px;
}

.notes-nav small {
  margin: 0 6px 16px;
}

.notes-nav button span {
  float: right;
  color: #8e8e96;
}

.notes-nav h5 {
  color: #8e8e96;
  letter-spacing: 0.07em;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 18px 10px 6px;
  font-size: 11px;
  font-weight: 400;
}

.notes-nav h5 button {
  float: right;
  height: 16px;
  padding: 0;
}

.trash {
  margin-top: auto;
}

.notes-list-empty { margin: 0; padding: 18px; font-size: 13px; color: var(--fg-muted); }
.notes-list {
  flex-shrink: 0;
  border-right: 1px solid #e5e5e8;
  overflow: auto;
  width: 360px;
}

.notes-list header {
  border-bottom: 1px solid #e5e5e8;
  padding: 16px 18px 12px;
}

.notes-list > button {
  display: block;
  width: 100%;
  padding: 18px;
  border-bottom: 1px solid #eee;
  border-radius: 0;
}

.notes-list b,
.notes-list small {
  display: block;
  margin-bottom: 8px;
}

.note-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.note-bar {
  display: flex;
  align-items: center;
  border-bottom: 1px solid #e5e5e8;
  height: 50px;
  min-height: 50px;
  box-sizing: border-box;
  flex-wrap: nowrap;
  padding: 0 20px;
  gap: 8px;
}

.note-bar > span {
  margin-left: auto;
  font-size: 12px;
  color: #74747c;
  flex-shrink: 0;
  white-space: nowrap;
}

.note-body {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.note-body article {
  flex: 1;
  min-width: 0;
  padding: 34px 40px;
}

.note-title {
  display: block;
  width: 100%;
  border: 0 !important;
  min-height: 1.25em;
  field-sizing: content;
  resize: none;
  overflow: hidden;
  outline: none;
  box-sizing: border-box;
  font: inherit;
  font-size: 30px !important;
  line-height: 1.25;
  font-weight: 600;
  letter-spacing: -.02em;
  padding: 0;
  margin: 10px 0 12px;
  background: transparent;
  color: var(--fg);
}

.note-tags {
  display: flex;
  color: #4652b8;
  align-items: center;
  gap: 6px;
  margin-bottom: 24px;
}

.note-info {
  border-left: 1px solid #e5e5e8;
  font-size: 13px;
  overflow-wrap: anywhere;
  width: 270px;
  flex-shrink: 0;
  padding: 34px 26px 0 0;
  border: 0;
  background: var(--bg);
}

.note-info label,
.note-info select {
  display: block;
  width: 100%;
}

.info-task {
  margin: 12px 0;
}

.info-task input {
  width: 100%;
  margin-top: 6px;
}

.tasks {
  flex: 1;
  padding: 26px 40px;
  overflow: auto;
}

.tasks h2 {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -.015em;
}

.task-controls {
  display: flex;
  margin: 0;
  gap: 8px;
  align-items: center;
  flex-shrink: 0;
}

.tasks form {
  display: flex;
  gap: 8px;
  height: 44px;
  box-sizing: border-box;
  border: 1.5px dashed var(--border-dashed);
  border-radius: 8px;
  padding: 0 14px;
  align-items: center;
  margin-bottom: 18px;
}

.tasks form input {
  flex: 1;
  border-style: dashed;
  min-width: 0;
  border: 0;
  background: transparent;
  font-size: 14px;
}

.task-group {
  border: 1px solid #e5e5e8;
  border-radius: 8px;
  overflow: hidden;
  margin: 0 0 18px;
}

.task-group header {
  background: #fafafb;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 42px;
  box-sizing: border-box;
  padding: 0 16px;
  font-size: 14px;
}

.task-row {
  display: flex;
  gap: 12px;
  padding: 10px 16px;
  border-top: 1px solid #f0f0f2;
  align-items: flex-start;
  font-size: 14.5px;
  line-height: 1.65;
}

.task-row span {
  flex: 1;
}

.done {
  text-decoration: line-through;
  color: #8e8e96;
}

.empty {
  padding: 40px;
  color: #74747c;
}

.notes-error {
  position: absolute;
  bottom: 10px;
  left: 260px;
  right: 10px;
  background: #f7e8e6;
  color: #93392f;
  padding: 12px;
  z-index: 10;
}

.notes-nav,
.notes-list,
.note-info {
  box-sizing: border-box;
}

.notes-nav > small {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  margin-bottom: 16px;
  white-space: nowrap;
}

.notes-nav > small svg {
  width: 12px;
  height: 12px;
}

.notes-nav button {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  height: 32px;
  padding: 0 10px;
  font: inherit;
  font-size: 13.5px;
}

.notes-nav button > span {
  margin-left: auto;
  font-size: 12px;
}

.notes-nav svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  color: var(--fg-muted);
}

.notes-nav .active svg {
  color: inherit;
}

.tag-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--notes-accent);
}

.list-heading {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 10px;
  height: 32px;
  font-size: 15px;
}

.list-heading > svg {
  width: 16px;
  height: 16px;
  color: var(--fg-muted);
}

.list-heading strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.list-heading small {
  margin: 0;
}

.create-note {
  margin-left: auto;
  width: 32px;
  height: 32px;
  padding: 0;
  justify-content: center;
  background: var(--notes-accent);
  color: white;
  border-color: transparent;
}

.list-group {
  height: 28px;
  display: flex;
  align-items: center;
  padding: 0 18px;
  background: var(--bg-muted);
  border-bottom: 1px solid var(--border-faint);
  color: var(--fg-icon);
  font-size: 11px;
  letter-spacing: .06em;
  text-transform: uppercase;
}

.note-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 100%;
  padding: 12px 18px;
  border-bottom: 1px solid var(--border-faint);
  border-radius: 0;
  font: inherit;
}

.note-row.active {
  box-shadow: inset 2px 0 0 var(--notes-accent);
  color: var(--fg);
}

.note-row b {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  margin: 0;
  width: 100%;
}

.note-row b svg {
  width: 13px;
  height: 13px;
  margin-left: auto;
  flex-shrink: 0;
  color: var(--notes-accent);
}

.note-preview {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: 13px;
  line-height: 1.45;
  color: var(--fg-secondary);
}

.note-preview time {
  color: var(--fg-icon);
  margin-right: 6px;
}

.row-tags {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.row-tags small {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  font-size: 11.5px;
}

.row-tags svg {
  width: 12px;
  height: 12px;
}

.tag-chip,
.note-tags span button {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 7px;
  border-radius: 4px;
  background: var(--notes-selected);
  color: var(--notes-accent);
  font-size: 11.5px;
}

.tag-chip[data-tag="вопросы"] {
  background: #f6efe0;
  color: #7a5c1d;
}

.tag-chip[data-tag="flaky"] {
  background: #f7e8e6;
  color: #93392f;
}

.note-bar :deep(.toolbar) {
  flex: 1;
  min-width: 0;
  flex-wrap: nowrap;
  overflow-x: auto;
  border: 0;
  padding: 0;
}

.note-actions {
  width: 32px;
  height: 32px;
  padding: 0;
  justify-content: center;
  border: 0;
}

.note-tags button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font: inherit;
  font-size: 12px;
  padding: 0 7px;
  height: 22px;
}

.note-tags svg {
  width: 12px;
  height: 12px;
}

.note-body :deep(.wiki-doc),
.note-body :deep(.tiptap) {
  font-size: 15px;
  line-height: 1.7;
  color: var(--fg-strong-2);
}

.note-body :deep(.tiptap h2) {
  font-size: 18px;
  font-weight: 600;
  margin: 18px 0 2px;
}

.note-body :deep(.tiptap p) {
  margin: 0 0 8px;
}

.note-info h4 {
  font-size: 11.5px;
  font-weight: 400;
  letter-spacing: .05em;
  text-transform: uppercase;
  color: var(--fg-muted);
  margin: 22px 0 8px;
}

.note-info > div {
  border-top: 1px solid var(--border-soft);
  padding: 9px 0;
}

.tasks-heading {
  display: flex;
  align-items: flex-end;
  gap: 14px;
  margin-bottom: 18px;
}

.tasks-heading > div:first-child {
  flex: 1;
}

.tasks-heading p {
  font-size: 13.5px;
  color: var(--fg-muted);
  margin: 5px 0 0;
}

.task-controls button,
.task-controls label {
  height: 26px;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: 13px;
  font: inherit;
  font-size: 12.5px;
  white-space: nowrap;
}

.task-controls button.active {
  border-color: transparent;
}

.tasks form > svg {
  width: 16px;
  height: 16px;
  color: var(--fg-icon);
}

.tasks form button {
  font: inherit;
  font-size: 13px;
}

.task-group header svg {
  width: 15px;
  height: 15px;
  color: var(--fg-muted);
}

.task-group header small {
  font-weight: 400;
  font-size: 12.5px;
}

.group-count {
  margin-left: auto;
  font-size: 12.5px;
  font-weight: 400;
  color: var(--fg-muted);
}

.group-open {
  font: inherit;
  font-size: 12.5px;
  color: var(--notes-accent);
  padding: 0;
}

.task-row > input[type="checkbox"] {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  margin: 3px 0 0;
  accent-color: var(--notes-accent);
}

.task-row :deep(p) {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.65;
  color: inherit;
}

.task-row > button {
  display: none;
}

.task-group header strong {
  font-weight: 600;
}

.task-row > input[type="date"],
.info-task input[type="date"] {
  box-sizing: border-box;
  width: 116px;
  min-width: 0;
  height: 24px;
  margin-top: 0;
  padding: 0;
  border: 0;
  border-bottom: 1px solid transparent;
  border-radius: 0;
  background: transparent;
  color: var(--fg-muted);
  font: inherit;
  font-size: 12.5px;
  line-height: 24px;
}

.task-row > input[type="date"]:hover,
.task-row > input[type="date"]:focus-visible,
.info-task input[type="date"]:hover,
.info-task input[type="date"]:focus-visible {
  border-bottom-color: var(--border-field);
}


.note-bar :deep(.toolbar > *),
.note-bar :deep(.toolbar button),
.note-bar :deep(.toolbar svg) {
  flex-shrink: 0;
  white-space: nowrap;
}

@media (max-width: 1200px) {
  .note-info {
    display: none;
  }
  .notes-list-empty { margin: 0; padding: 18px; font-size: 13px; color: var(--fg-muted); }
.notes-list {
    width: 240px;
  }
  .note-body article {
    padding: 24px;
  }
  .notes-nav {
    width: 200px;
  }
}

@media (max-width:1400px) {
  .tasks-heading {
    flex-wrap: wrap;
  }
}
</style>

<style scoped src="@/components/wiki/wiki-doc.css"></style>


