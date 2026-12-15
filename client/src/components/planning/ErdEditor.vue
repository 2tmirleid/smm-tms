<template>
  <div class="erd">
    <div class="erd-tools">
      <SelectField v-if="schemas.length" v-model="activeId" :options="schemaOptions" class="erd-picker"
                   aria-label="ER-диаграмма" @update:model-value="source = null"/>
      <button v-if="editable" class="btn" type="button" @click="newSchema">Новая схема</button>
      <button v-if="editable" class="btn" type="button" @click="openSql('import')">Импорт SQL</button>
      <button v-if="importReport" class="btn" type="button" @click="showImportReport = true">Отчёт импорта</button>
      <button v-if="current" class="btn" type="button" @click="openSql('export')">Экспорт SQL</button>
      <button v-if="editable && current" class="btn" type="button" @click="addTable"><PlusIcon/> Таблица</button>
      <button v-if="editable && current" class="btn" type="button" :aria-pressed="linkMode" @click="toggleLinks"><LinkIcon/> Внешний ключ</button>
      <button v-if="editable && current" class="btn" type="button" @click="renameSchema">Переименовать схему</button>
    </div>

    <p v-if="!current" class="erd-empty">Создайте ER-диаграмму или импортируйте PostgreSQL DDL.</p>
    <template v-else>
      <div class="erd-workspace">
        <div class="erd-scroll" ref="scroll" tabindex="0" aria-label="Полотно ER-диаграммы">
          <div class="erd-surface" :style="{width: width + 'px', height: height + 'px'}"
               @pointermove="move" @pointerup="finishMove" @pointercancel="cancelMove">
            <canvas ref="canvas" :width="width" :height="height" aria-hidden="true"/>
            <article v-for="table in current.tables" :key="table.id" class="erd-table" :style="positionStyle(table)">
              <header @pointerdown="startMove($event, table)">
                <button class="erd-title" type="button" :title="nameOf(table)" @click="openTable(table)">{{ nameOf(table) }}</button>
              </header>
              <button v-for="column in table.columns" :key="column.id" type="button" class="erd-column"
                      :class="{ 'erd-column--source': source?.table === table.id && source.columns[0] === column.id }"
                      @click="chooseColumn(table, column)">
                <span class="erd-keys">{{ columnKeys(table, column) }}</span>
                <span class="erd-name">{{ column.name }}</span><span class="erd-type">{{ column.type }}</span>
              </button>
              <button v-if="editable" type="button" class="erd-add-column" @click="openTable(table, true)">+ Столбец</button>
            </article>
          </div>
        </div>

        <aside class="erd-inspector">
          <h2>Проверка схемы</h2>
          <ul v-if="warnings.length" class="erd-warnings"><li v-for="(warning, index) in warnings" :key="index">{{ warning }}</li></ul>
          <p v-else>Ошибок в схеме нет.</p>
          <h2>Связи</h2>
          <p v-if="linkMode" role="status">{{ source ? 'Выберите целевой столбец.' : 'Выберите столбец внешнего ключа.' }}</p>
          <p v-else-if="!current.links.length">Связей пока нет.</p>
          <ul v-if="current.links.length" class="erd-link-list">
            <li v-for="link in current.links" :key="link.id">
              <strong>{{ endpointLabel(link.from) }} → {{ endpointLabel(link.to) }}</strong>
              <span>{{ cardinality(link) }}</span>
              <button v-if="editable" class="link-btn" type="button" @click="removeLink(link.id)">Убрать связь</button>
            </li>
          </ul>
        </aside>
      </div>
    </template>

    <BaseModal v-if="titleEdit !== null" title="Название схемы" @close="titleEdit = null">
      <form id="erd-title-form" @submit.prevent="saveTitle"><input v-model.trim="titleEdit" class="field" aria-label="Название" required maxlength="120"></form>
      <template #footer><button class="btn-primary" type="submit" form="erd-title-form">Применить</button></template>
    </BaseModal>

    <BaseModal v-if="tableEdit" title="Таблица" :width="920" @close="tableEdit = null">
      <form id="erd-table-form" class="erd-form" @submit.prevent="saveTable">
        <div class="erd-identity">
          <label>Схема <input v-model.trim="tableEdit.schema" class="field" placeholder="public" maxlength="63" :disabled="!editable"></label>
          <label>Имя таблицы <input v-model.trim="tableEdit.name" class="field" required maxlength="63" :disabled="!editable"></label>
        </div>
        <div class="erd-columns">
          <div class="erd-column-fields erd-column-head"><span>Имя столбца</span><span>Тип PostgreSQL</span><span>PK</span><span>UNIQUE</span><span>NOT NULL</span><span>Порядок</span></div>
          <div v-for="(column, index) in tableEdit.columns" :key="column.id" class="erd-column-fields">
            <input v-model.trim="column.name" class="field" :aria-label="'Имя столбца ' + (index + 1)" required maxlength="63" :disabled="!editable">
            <input v-model.trim="column.type" class="field" list="erd-pg-types" :aria-label="'Тип столбца ' + (index + 1)" required maxlength="80" :disabled="!editable">
            <input v-model="column.pk" type="checkbox" :aria-label="'Первичный ключ: ' + column.name" :disabled="!editable">
            <input v-model="column.unique" type="checkbox" :aria-label="'Уникальный: ' + column.name" :disabled="!editable">
            <input v-model="column.required" type="checkbox" :aria-label="'Обязательный: ' + column.name" :disabled="!editable || column.pk">
            <div v-if="editable" class="erd-order">
              <button class="btn btn-sm" type="button" aria-label="Выше" :disabled="index === 0" @click="moveColumn(index, -1)">↑</button>
              <button class="btn btn-sm" type="button" aria-label="Ниже" :disabled="index === tableEdit.columns.length - 1" @click="moveColumn(index, 1)">↓</button>
              <button class="btn btn-sm" type="button" aria-label="Удалить столбец" @click="tableEdit.columns.splice(index, 1)">×</button>
            </div>
          </div>
        </div>
        <datalist id="erd-pg-types"><option v-for="type in types" :key="type" :value="type"/></datalist>
        <button v-if="editable" class="btn" type="button" @click="addColumn()">+ Столбец</button>
      </form>
      <template #footer>
        <button v-if="editable" class="btn" type="button" @click="removeTable">Удалить таблицу</button>
        <button class="btn" type="button" @click="tableEdit = null">Закрыть</button>
        <button v-if="editable" class="btn-primary" type="submit" form="erd-table-form">Применить</button>
      </template>
    </BaseModal>

    <BaseModal v-if="showImportReport && importReport" title="Отчёт импорта DDL" :width="780" @close="showImportReport = false">
      <p role="status">Таблиц — {{ importReport.tables }}, внешних ключей — {{ importReport.links }}, записей в отчёте — {{ importReport.skipped.length }}.</p>
      <p v-if="!importReport.skipped.length">Все определения перенесены.</p>
      <ul v-else class="erd-import-report">
        <li v-for="({sql: command, reason}, index) in importReport.skipped" :key="index">
          <strong>{{ reason }}</strong>
          <code>{{ command.length > 240 ? command.slice(0, 240) + '…' : command }}</code>
        </li>
      </ul>
      <template #footer><button class="btn-primary" type="button" @click="showImportReport = false">К схеме</button></template>
    </BaseModal>
    <BaseModal v-if="sqlMode" :title="sqlMode === 'import' ? 'Импорт PostgreSQL DDL' : 'Экспорт PostgreSQL DDL'" :width="850" @close="sqlMode = null">
      <form id="erd-sql-form" class="erd-form" @submit.prevent="applyImport">
        <template v-if="sqlMode === 'import'">
          <p>Вставьте DDL PostgreSQL или выберите SQL-файл. Импорт создаст отдельную схему и покажет, что удалось перенести.</p>
          <label class="erd-file">Файл SQL <input type="file" accept=".sql,text/plain" @change="readSqlFile"></label>
        </template>
        <textarea v-model="sql" class="field erd-sql" rows="16" spellcheck="false" aria-label="SQL" :readonly="sqlMode === 'export'"/>
        <p v-if="sqlError" role="alert" class="erd-sql-error">{{ sqlError }}</p>
      </form>
      <template #footer>
        <button class="btn" type="button" @click="sqlMode = null">Закрыть</button>
        <button v-if="sqlMode === 'import'" class="btn-primary" type="submit" form="erd-sql-form" :disabled="!sql.trim()">Импортировать</button>
        <button v-else class="btn-primary" type="button" :disabled="!sql" @click="downloadSql">Скачать .sql</button>
      </template>
    </BaseModal>
  </div>
</template>

<script>
import BaseModal from '@/components/BaseModal.vue'
import SelectField from '@/components/SelectField.vue'
import PlusIcon from '@/components/Icons/PlusIcon.vue'
import LinkIcon from '@/components/Icons/LinkIcon.vue'
import { planningId } from '@/utils/planning'
import { PG_TYPES, exportSql, importSql, inspectSchema, isUnique, resolveColumns } from '@/utils/erdSql.js'

const TABLE_WIDTH = 270
const TITLE_HEIGHT = 36
const ROW_HEIGHT = 28
const nameOf = ({schema, name}) => schema ? schema + '.' + name : name

export default {
  components: { BaseModal, SelectField, PlusIcon, LinkIcon },
  props: { content: {type: Object, required: true}, editable: Boolean },
  emits: ['change'],
  data: () => ({activeId: null, linkMode: false, source: null, tableEdit: null, titleEdit: null,
    sqlMode: null, sql: '', sqlError: '', importReport: null, showImportReport: false, drag: null, types: PG_TYPES}),
  computed: {
    schemas() { return this.content.erDiagrams ?? [] },
    schemaOptions() { return this.schemas.map(({id, title}) => ({value: id, label: title})) },
    current() { return this.schemas.find(({id}) => id === this.activeId) ?? this.schemas[0] },
    warnings() { return this.current ? inspectSchema(this.current) : [] },
    width() { return Math.max(1250, ...this.current.tables.map((table) => table.x + TABLE_WIDTH + 80)) },
    height() { return Math.max(820, ...this.current.tables.map((table) => table.y + TITLE_HEIGHT + ROW_HEIGHT * (table.columns.length + 2))) },
  },
  watch: {
    current: {immediate: true, handler(current) {
      if (current && !this.schemas.some(({id}) => id === this.activeId)) this.activeId = current.id
      this.$nextTick(this.paint)
    }},
  },
  methods: {
    nameOf,
    update(fields) {
      this.$emit('change', {...this.content, erDiagrams: this.schemas.map((schema) =>
        schema.id === this.current.id ? {...schema, ...fields} : schema)})
    },
    insertSchema(fields) {
      const schema = {id: planningId(), ...fields}
      this.$emit('change', {...this.content, erDiagrams: [...this.schemas, schema]})
      this.activeId = schema.id
      this.source = null
      this.linkMode = false
    },
    newSchema() { this.insertSchema({title: 'Новая схема', tables: [], links: []}) },
    renameSchema() { this.titleEdit = this.current.title },
    saveTitle() {
      if (!this.titleEdit?.trim()) return
      this.update({title: this.titleEdit.trim()})
      this.titleEdit = null
    },
    addTable() {
      const scroll = this.$refs.scroll
      const offset = this.current.tables.length % 6 * 35
      const table = {id: planningId(), schema: '', name: 'table_' + (this.current.tables.length + 1),
        columns: [], uniqueGroups: [], x: scroll.scrollLeft + 24 + offset, y: scroll.scrollTop + 24 + offset}
      this.tableEdit = table
      this.addColumn({name: 'id', type: 'bigint', pk: true, required: true})
    },
    openTable(table, add = false) {
      this.tableEdit = {...table, columns: table.columns.map((column) => ({...column}))}
      if (add) this.addColumn()
    },
    addColumn(fields = {}) {
      this.tableEdit.columns.push({id: planningId(), name: '', type: 'text', pk: false, unique: false, required: false, ...fields})
    },
    moveColumn(index, shift) {
      const columns = this.tableEdit.columns
      const other = index + shift
      const [column] = columns.splice(index, 1)
      columns.splice(other, 0, column)
    },
    saveTable() {
      if (!this.editable || !this.tableEdit.name) return
      const ids = new Set(this.tableEdit.columns.map(({id}) => id))
      const table = {...this.tableEdit, uniqueGroups: this.tableEdit.uniqueGroups.filter((group) => group.every((id) => ids.has(id)))}
      const exists = this.current.tables.some(({id}) => id === table.id)
      this.update({tables: exists ? this.current.tables.map((item) => item.id === table.id ? table : item) : [...this.current.tables, table]})
      this.tableEdit = null
    },
    removeTable() {
      if (!window.confirm('Удалить таблицу из схемы? Связи с ней будут отмечены как недействительные.')) return
      this.update({tables: this.current.tables.filter(({id}) => id !== this.tableEdit.id)})
      this.tableEdit = null
      this.source = null
    },
    toggleLinks() { this.linkMode = !this.linkMode; this.source = null },
    chooseColumn(table, column) {
      if (!this.linkMode || !this.editable) return this.openTable(table)
      const endpoint = {table: table.id, columns: [column.id]}
      if (!this.source) { this.source = endpoint; return }
      const from = this.source
      this.source = null
      if (from.table === endpoint.table && from.columns[0] === column.id) return
      const duplicate = this.current.links.some((link) => JSON.stringify([link.from, link.to]) === JSON.stringify([from, endpoint]))
      if (!duplicate) this.update({links: [...this.current.links, {id: planningId(), from, to: endpoint, actions: ''}]})
    },
    removeLink(id) { this.update({links: this.current.links.filter((link) => link.id !== id)}) },
    columnKeys(table, column) {
      const foreign = this.current.links.some(({from}) => from.table === table.id && from.columns.includes(column.id))
      return [column.pk && 'PK', foreign && 'FK', column.unique && 'UQ'].filter(Boolean).join(' ')
    },
    endpointLabel(endpoint) {
      const result = resolveColumns(this.current, endpoint)
      return result ? nameOf(result.table) + '.' + result.columns.map(({name}) => name).join(', ') : 'Поле отсутствует'
    },
    cardinality(link) {
      const from = resolveColumns(this.current, link.from)
      const to = resolveColumns(this.current, link.to)
      if (!from || !to) return 'Связь требует исправления'
      return (isUnique(from.table, link.from.columns) ? '1' : 'N') + ' → 1'
    },
    pos(table) { return this.drag?.id === table.id ? this.drag : table },
    positionStyle(table) { const {x, y} = this.pos(table); return {left: x + 'px', top: y + 'px'} },
    startMove(event, table) {
      if (!this.editable || event.button !== 0 || this.linkMode) return
      this.drag = {id: table.id, x: table.x, y: table.y, originX: table.x, originY: table.y, pointerX: event.clientX, pointerY: event.clientY}
    },
    move(event) {
      if (!this.drag || !(event.buttons & 1)) return
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId)
      this.drag.x = Math.round(Math.max(0, this.drag.originX + event.clientX - this.drag.pointerX))
      this.drag.y = Math.round(Math.max(0, this.drag.originY + event.clientY - this.drag.pointerY))
      this.paint()
    },
    cancelMove() { this.drag = null; this.$nextTick(this.paint) },
    finishMove() {
      if (!this.drag) return
      const {id, x, y, originX, originY} = this.drag
      this.drag = null
      if (x !== originX || y !== originY) this.update({tables: this.current.tables.map((table) => table.id === id ? {...table, x, y} : table)})
    },
    paint() {
      const ctx = this.$refs.canvas?.getContext('2d')
      if (!ctx || !this.current) return
      ctx.clearRect(0, 0, this.width, this.height)
      ctx.font = '12px system-ui'
      ctx.strokeStyle = '#58708d'
      ctx.fillStyle = '#314662'
      for (const link of this.current.links) {
        const from = resolveColumns(this.current, link.from)
        const to = resolveColumns(this.current, link.to)
        if (!from || !to) continue
        const a = this.pos(from.table)
        const b = this.pos(to.table)
        const y1 = a.y + TITLE_HEIGHT + ROW_HEIGHT * (from.table.columns.indexOf(from.columns[0]) + 0.5)
        const y2 = b.y + TITLE_HEIGHT + ROW_HEIGHT * (to.table.columns.indexOf(to.columns[0]) + 0.5)
        const right = a.x <= b.x
        const overlap = Math.abs(a.x - b.x) < TABLE_WIDTH + 35
        const x1 = a.x + (right || overlap ? TABLE_WIDTH : 0)
        const x2 = b.x + (!right || overlap ? TABLE_WIDTH : 0)
        const bend = overlap ? Math.max(x1, x2) + 35 : (x1 + x2) / 2
        ctx.beginPath()
        ctx.moveTo(x1, y1); ctx.lineTo(bend, y1); ctx.lineTo(bend, y2); ctx.lineTo(x2, y2); ctx.stroke()
        ctx.fillText(isUnique(from.table, link.from.columns) ? '1' : 'N', x1 + (right || overlap ? 4 : -15), y1 - 4)
        ctx.fillText('1', x2 + (!right || overlap ? 4 : -12), y2 - 4)
      }
    },
    openSql(mode) {
      this.sqlMode = mode
      this.sql = ''
      this.sqlError = ''
      if (mode === 'export') {
        try { this.sql = exportSql(this.current) } catch (error) { this.sqlError = error.message }
      }
    },
    async readSqlFile(event) {
      const file = event.target.files?.[0]
      if (!file) return
      this.sqlError = ''
      try {
        if (file.size > 800_000) throw new Error('Размер SQL-файла превышает 800 КБ')
        const sql = await file.text()
        if (this.sqlMode === 'import') this.sql = sql
      } catch (error) {
        this.sqlError = error.message
      } finally {
        event.target.value = ''
      }
    },
    applyImport() {
      if (!this.editable || this.sqlMode !== 'import') return
      try {
        const {tables, links, skipped} = importSql(this.sql)
        this.insertSchema({title: 'Импорт PostgreSQL', tables, links})
        this.importReport = {tables: tables.length, links: links.length, skipped}
        this.sqlMode = null
        this.showImportReport = true
      } catch (error) { this.sqlError = error.message }
    },
    downloadSql() {
      const url = URL.createObjectURL(new Blob([this.sql], {type: 'text/plain;charset=utf-8'}))
      const link = document.createElement('a')
      link.href = url
      link.download = 'schema.sql'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    },
  },
}
</script>

<style scoped>
.erd-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 12px; margin-bottom: 12px; background: var(--bg); border: 1px solid var(--border); border-radius: 12px; }
.erd-picker { width: min(230px, 100%); }
.erd-tools [aria-pressed="true"] { background: var(--brand-soft); color: var(--brand-fill); }
.erd-empty { padding: 36px; text-align: center; background: var(--bg); border: 1px dashed var(--border-dashed); border-radius: 12px; }
.erd-workspace { display: grid; grid-template-columns: minmax(0, 1fr) 235px; border: 1px solid var(--border); border-radius: 12px; overflow: hidden; background: var(--bg); }
.erd-scroll { height: min(67vh, 750px); overflow: auto; }
.erd-surface { position: relative; background: repeating-linear-gradient(90deg, #e8edf5 0 1px, transparent 1px 20px), repeating-linear-gradient(#e8edf5 0 1px, #f8fafc 1px 20px); }
.erd-surface canvas { position: absolute; inset: 0; pointer-events: none; }
.erd-table { position: absolute; width: 270px; background: var(--bg); border-radius: 8px; box-shadow: 0 0 0 1px #91a2ba, 0 2px 6px #263b591c; }
.erd-table header { display: flex; height: 36px; background: #e7eefb; border-radius: 8px 8px 0 0; touch-action: none; cursor: grab; }
.erd-title { width: 100%; padding: 0 10px; text-align: left; font: 600 14px var(--font-mono); color: #233957; border: 0; background: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: inherit; }
.erd-column { display: grid; grid-template-columns: 41px minmax(0, 1fr) minmax(0, 86px); align-items: center; text-align: left; height: 28px; width: 100%; gap: 4px; padding: 0 8px; border: 0; border-top: 1px solid var(--border-soft); background: var(--bg); font: 12px var(--font-ui); color: var(--fg); cursor: pointer; }
.erd-column:hover, .erd-column--source { background: var(--brand-soft); }
.erd-column span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erd-type { color: var(--fg-muted); }
.erd-keys { color: var(--brand-fill); font: 11px var(--font-mono); }
.erd-add-column { border: 0; border-top: 1px solid var(--border-soft); width: 100%; padding: 6px; background: var(--bg); border-radius: 0 0 8px 8px; color: var(--brand-fill); cursor: pointer; }
.erd-inspector { padding: 14px; border-left: 1px solid var(--border); overflow: auto; max-height: min(67vh, 750px); font-size: 13px; overflow-wrap: anywhere; }
.erd-inspector h2 { font-size: 14px; margin: 0 0 8px; color: var(--fg); }
.erd-inspector p { margin: 0 0 14px; color: var(--fg-secondary); }
.erd-warnings { padding-left: 18px; color: #8c3730; }
.erd-link-list { padding: 0; list-style: none; }
.erd-link-list li { display: grid; justify-items: start; gap: 4px; padding-block: 8px; border-top: 1px solid var(--border-soft); }
.erd-form { display: grid; gap: 10px; }
.erd-identity { display: grid; grid-template-columns: 1fr 2fr; gap: 10px; }
.erd-identity label { display: grid; gap: 5px; }
.erd-columns { overflow-x: auto; }
.erd-column-fields { min-width: 580px; display: grid; grid-template-columns: minmax(130px,1fr) minmax(130px,1fr) 40px 65px 70px 115px; gap: 6px; align-items: center; margin-bottom: 6px; }
.erd-column-head { color: var(--fg-muted); font-size: 12px; }
.erd-column-fields input[type="checkbox"] { justify-self: start; }
.erd-order { display: flex; gap: 2px; }
.erd-sql { width: 100%; font-family: var(--font-mono); resize: vertical; }
.erd-file { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.erd-sql-error { color: #8c3730; white-space: pre-line; }
@media (max-width: 730px) { .erd-workspace { grid-template-columns: 1fr; } .erd-inspector { border: 0; border-top: 1px solid var(--border); } }
.erd-import-report { list-style: none; padding: 0; margin: 0; }
.erd-import-report li { display: grid; gap: 5px; padding: 9px 0; border-top: 1px solid var(--border-soft); }
.erd-import-report code { white-space: pre-wrap; overflow-wrap: anywhere; color: var(--fg-secondary); }
</style>
