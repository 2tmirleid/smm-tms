<template>
  <div class="workspace" :class="{ 'workspace--diagram': !board }">
    <div class="workspace-tools">
      <SelectField v-if="documents.length" v-model="activeId" class="workspace-picker" :options="documentOptions"
                   aria-label="Выбрать документ" @update:model-value="resetSelection"/>
      <button v-if="editable" class="btn" type="button" @click="editText('document')"><PlusIcon/> {{ board ? 'Новая доска' : 'Новая диаграмма' }}</button>
      <button v-if="editable && current" class="btn" type="button" @click="editText('rename')"><PencilIcon/> Переименовать</button>
      <button v-if="editable && current" class="btn workspace-delete" type="button" @click="removeDocument"><TrashIcon/><span>Удалить</span></button>
    </div>
    <div v-if="!current" class="workspace-empty"><component :is="board ? 'PencilIcon' : 'TableIcon'"/><p>{{ board ? 'В проекте пока нет досок.' : 'В проекте пока нет диаграмм.' }}</p></div>
    <template v-else>
      <div v-if="editable" class="workspace-tools workspace-editor-tools">
        <button class="btn" type="button" :aria-pressed="mode === 'select'" @click="setMode('select')">Выбор</button>
        <button v-if="board" class="btn" type="button" @click="addNode('sticky')">Стикер</button>
        <button v-if="board" class="btn" type="button" @click="addNode('text')">Текст</button>
        <button v-if="board" class="btn" type="button" :aria-pressed="mode === 'pen'" @click="setMode('pen')">Карандаш</button>
        <template v-else>
          <button class="btn" type="button" :aria-pressed="mode === 'link'" @click="setMode('link')"><LinkIcon/> Соединить</button>
        </template>
        <label v-if="board" class="color-field">Цвет <input v-model="color" type="color" aria-label="Цвет карандаша"></label>
        <button v-if="board && selected" class="btn" type="button" @click="startNodeEdit(selected)">Изменить текст</button>
        <button v-if="board && selected" class="btn" type="button" @click="removeSelected">Удалить элемент</button>
        <button v-if="board && current.strokes.length" class="btn" type="button" @click="removeLastStroke">Убрать последний штрих</button>
        <button v-if="!board" class="btn" type="button" @click="showKeys = true">Горячие клавиши</button>
        <span v-if="mode === 'link'" class="workspace-hint" role="status">{{ sourceId ? 'Выберите конечный блок' : 'Выберите начальный блок' }}</span>
      </div>
      <div class="workspace-layout">
        <aside v-if="!board && editable" class="diagram-palette" aria-label="Библиотека фигур">
          <h2>Фигуры</h2>
          <div class="diagram-shapes">
            <button v-for="(label, kind) in shapes" :key="kind" type="button" draggable="true"
                    class="diagram-shape" @dragstart="startShapeDrag($event, kind)" @dragend="draggedShape = null" @click="addNode(kind)">
              <span class="diagram-shape-icon" :data-shape="kind" aria-hidden="true"></span>
              <span>{{ label }}</span>
            </button>
          </div>
        </aside>
        <div class="workspace-scroll" tabindex="0" aria-label="Рабочее поле"
             @dragover="allowShapeDrop" @drop="dropShape">
        <div ref="surface" class="workspace-surface" :class="{ 'workspace-surface--pen': mode === 'pen' }"
             @pointerdown.self="beginStroke" @pointermove="movePointer" @pointerup="finishPointer" @pointercancel="cancelPointer">
          <canvas ref="canvas" :width="width" :height="height" aria-hidden="true"/>
          <template v-for="node in current.nodes" :key="node.id">
            <textarea v-if="nodeEdit?.id === node.id" ref="nodeInput" v-model="nodeEdit.text"
                      class="workspace-node workspace-node-input" :data-shape="node.kind" :style="nodeStyle(node)"
                      aria-label="Текст элемента" maxlength="200" @blur="finishNodeEdit"
                      @keydown.esc.stop.prevent="cancelNodeEdit"/>
            <button v-else type="button" class="workspace-node"
                  :class="{ 'workspace-node--selected': selected === node.id || sourceId === node.id }"
                  :data-shape="node.kind" :style="nodeStyle(node)"
                  :aria-label="node.text || shapes[node.kind] || (node.kind === 'sticky' ? 'Стикер' : 'Текст')" :disabled="!editable"
                  @pointerdown.stop="beginNode($event, node)" @click="chooseNode(node)" @dblclick="mode === 'select' && startNodeEdit(node.id)"
                  @keydown.f2.prevent="startNodeEdit(node.id)">
            <span v-if="node.text">{{ node.text }}</span>
            <span v-else-if="node.kind === 'text'" class="workspace-node-placeholder">Текст</span>
            </button>
          </template>
        </div>
      </div>
        <aside v-if="!board" class="diagram-inspector" aria-label="Свойства фигуры">
          <h2>Свойства</h2>
          <template v-if="selectedNode">
            <strong>{{ shapes[selectedNode.kind] }}</strong>
            <div v-if="editable" class="diagram-inspector-controls">
              <button class="btn btn-sm" type="button" @click="startNodeEdit(selected)"><PencilIcon/> Текст</button>
              <button class="btn btn-sm" type="button" @click="removeSelected"><TrashIcon/> Удалить</button>
            </div>
            <div v-if="editable" class="diagram-colors" role="group" aria-label="Заливка фигуры">
              <button v-for="(label, value) in fills" :key="value" class="diagram-color" type="button"
                      :style="{ background: value }" :aria-label="label" :title="label"
                      :aria-pressed="(selectedNode.fill ?? '#ffffff') === value" @click="setFill(value)"></button>
            </div>
            <ul v-if="selectedLinks.length" class="diagram-links">
              <li v-for="link in selectedLinks" :key="link.id">
                <span>{{ nodeText(link.from) || 'Фигура' }} → {{ nodeText(link.to) || 'Фигура' }}</span>
                <button v-if="editable" class="link-btn" type="button" @click="removeLink(link.id)">Убрать связь</button>
              </li>
            </ul>
          </template>
          <p v-else>Выберите фигуру на полотне.</p>
        </aside>
      </div>
    </template>
    <BaseModal v-if="showKeys" title="Горячие клавиши" @close="showKeys = false">
      <dl class="diagram-shortcuts">
        <template v-for="([key, label]) in shortcuts" :key="key"><dt><kbd>{{ key }}</kbd></dt><dd>{{ label }}</dd></template>
      </dl>
    </BaseModal>
    <BaseModal v-if="draft" title="Название" @close="draft = null">
      <form id="workspace-text" @submit.prevent="saveText">
        <textarea v-model.trim="draft.text" class="field workspace-text" aria-label="Текст" required maxlength="200" rows="3" autofocus></textarea>
      </form>
      <template #footer><button class="btn-primary" type="submit" form="workspace-text">Сохранить</button></template>
    </BaseModal>
  </div>
</template>

<script>
import { planningId } from '@/utils/planning'
import SelectField from '@/components/SelectField.vue'
import PlusIcon from '@/components/Icons/PlusIcon.vue'
import PencilIcon from '@/components/Icons/PencilIcon.vue'
import TrashIcon from '@/components/Icons/TrashIcon.vue'
import TableIcon from '@/components/Icons/TableIcon.vue'
import LinkIcon from '@/components/Icons/LinkIcon.vue'
import BaseModal from '@/components/BaseModal.vue'

const NODE_WIDTH = 145
const NODE_HEIGHT = 64

export default {
  components: { BaseModal, SelectField, PlusIcon, PencilIcon, TrashIcon, TableIcon, LinkIcon },
  props: { content: Object, editable: Boolean, board: Boolean },
  emits: ['change'],
  data: () => ({
    activeId: null, mode: 'select', selected: null, sourceId: null, drag: null, stroke: null,
    color: '#4652b8', draft: null, nodeEdit: null, draggedShape: null, showKeys: false,
    shortcuts: [['V', 'Выбор'], ['C', 'Соединить'], ['1 / 2 / 3', 'Блок / решение / овал'],
      ['F2', 'Редактировать текст'], ['Delete', 'Удалить фигуру'], ['↑ ↓ ← →', 'Сдвинуть фигуру'],
      ['Shift + стрелки', 'Сдвинуть на 10 px'], ['Esc', 'Снять выбор или отменить соединение']],
    fills: {'#ffffff': 'Белая заливка', '#e3edff': 'Голубая заливка', '#def2e9': 'Зелёная заливка', '#fff0d6': 'Янтарная заливка', '#f4e7fa': 'Сиреневая заливка'}, width: 1400, height: 900,
    shapes: { rectangle: 'Блок', diamond: 'Решение', ellipse: 'Овал' },
  }),
  computed: {
    documents() { return this.content.documents ?? [] },
    documentOptions() { return this.documents.map(({id, title}) => ({value: id, label: title})) },
    selectedNode() { return this.current?.nodes.find(({id}) => id === this.selected) },
    selectedLinks() { return this.current?.links.filter(({from, to}) => from === this.selected || to === this.selected) ?? [] },
    current() { return this.documents.find(({id}) => id === this.activeId) ?? this.documents[0] },
  },
  watch: {
    current: { immediate: true, handler() { this.$nextTick(this.paint) } },
  },
  mounted() {
    this.activeId = this.current?.id ?? null
    this.paint()
    window.addEventListener('pointerdown', this.onOutsidePointer, true)
    window.addEventListener('keydown', this.onShortcut)
  },
  beforeUnmount() {
    window.removeEventListener('pointerdown', this.onOutsidePointer, true)
    window.removeEventListener('keydown', this.onShortcut)
  },
  methods: {
    onShortcut(event) {
      if (this.board || !this.editable || !this.current || this.draft || this.showKeys || this.nodeEdit
          || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey
          || event.target.closest?.('input, textarea, select, [contenteditable], [role="menu"]')) return

      const shapes = {Digit1: 'rectangle', Digit2: 'diamond', Digit3: 'ellipse'}
      const arrows = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}
      if (event.code === 'KeyV') this.setMode('select')
      else if (event.code === 'KeyC') this.setMode('link')
      else if (shapes[event.code]) this.addNode(shapes[event.code])
      else if (event.key === 'Escape') this.resetSelection()
      else if (event.key === 'F2' && this.selectedNode) this.startNodeEdit(this.selected)
      else if (event.key === 'Delete' && this.selectedNode) this.removeSelected()
      else if (arrows[event.key] && this.selectedNode && this.mode === 'select') {
        const [dx, dy] = arrows[event.key]
        const step = event.shiftKey ? 10 : 1
        const {id, x, y} = this.selectedNode
        this.changeDocument({nodes: this.current.nodes.map((node) => node.id === id ? {...node,
          x: Math.max(0, Math.min(this.width - NODE_WIDTH, x + dx * step)),
          y: Math.max(0, Math.min(this.height - NODE_HEIGHT, y + dy * step)),
        } : node)})
      } else return
      event.preventDefault()
    },
    nodeText(id) { return this.current.nodes.find((node) => node.id === id)?.text },
    resetSelection() { this.selected = null; this.sourceId = null; this.mode = 'select' },
    setMode(mode) { this.resetSelection(); this.mode = mode },
    changeDocument(fields) {
      this.$emit('change', {...this.content, documents: this.documents.map((document) =>
        document.id === this.current.id ? {...document, ...fields} : document)})
    },
    async startNodeEdit(id) {
      if (!this.editable) return
      const node = this.current?.nodes.find((item) => item.id === id)
      if (!node) return
      this.setMode('select')
      this.selected = id
      this.nodeEdit = {id, documentId: this.current.id, text: node.text}
      await this.$nextTick()
      const input = this.$refs.nodeInput?.[0]
      input?.focus({preventScroll: true})
      if (input) input.setSelectionRange(input.value.length, input.value.length)
    },
    onOutsidePointer(event) {
      const input = this.$refs.nodeInput?.[0]
      if (input && !input.contains(event.target)) this.finishNodeEdit()
    },
    finishNodeEdit() {
      const edit = this.nodeEdit
      if (!edit) return
      this.nodeEdit = null
      if (this.current?.id !== edit.documentId || !this.editable) return
      const text = edit.text.trim()
      if (this.current.nodes.find(({id}) => id === edit.id)?.text === text) return
      this.changeDocument({nodes: this.current.nodes.map((node) => node.id === edit.id ? {...node, text} : node)})
    },
    cancelNodeEdit() { this.nodeEdit = null },
    editText(kind) {
      if (!this.editable) return
      this.draft = {kind, text: kind === 'rename' ? this.current.title : ''}
    },
    saveText() {
      const {kind, text} = this.draft
      if (!this.editable || !text) return
      if (kind === 'document') {
        const document = {id: planningId(), title: text, nodes: [], links: [], strokes: []}
        this.$emit('change', {...this.content, documents: [...this.documents, document]})
        this.activeId = document.id
        this.resetSelection()
      } else if (kind === 'rename') {
        this.changeDocument({title: text})

      }
      this.draft = null
    },
    startShapeDrag(event, kind) {
      this.draggedShape = kind
      event.dataTransfer.effectAllowed = 'copy'
      event.dataTransfer.setData('text/plain', kind)
    },
    allowShapeDrop(event) {
      if (!this.draggedShape || !this.editable) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'copy'
    },
    dropShape(event) {
      if (!this.draggedShape || !this.editable) return
      event.preventDefault()
      this.addNode(this.draggedShape, this.point(event))
      this.draggedShape = null
    },
    setFill(fill) {
      if (!this.editable || !this.selectedNode) return
      this.changeDocument({nodes: this.current.nodes.map((node) => node.id === this.selected ? {...node, fill} : node)})
    },
    addNode(kind, point) {
      if (!this.editable || !this.current) return
      const index = this.current.nodes.length
      const viewport = this.$refs.surface.parentElement
      const x = Math.max(0, Math.min(this.width - NODE_WIDTH, point ? point[0] - NODE_WIDTH / 2 : viewport.scrollLeft + 24 + (index % 4) * 38))
      const y = Math.max(0, Math.min(this.height - NODE_HEIGHT, point ? point[1] - NODE_HEIGHT / 2 : viewport.scrollTop + 24 + (index % 7) * 38))
      const node = {id: planningId(), kind, text: '', x: Math.round(x), y: Math.round(y)}
      this.setMode('select')
      this.selected = node.id
      this.changeDocument({nodes: [...this.current.nodes, node]})
    },
    chooseNode(node) {
      if (!this.editable || this.mode === 'pen') return
      this.selected = node.id
      if (this.mode !== 'link') return
      if (!this.sourceId) { this.sourceId = node.id; return }
      const from = this.sourceId
      this.sourceId = null
      if (from === node.id || this.current.links.some((link) => link.from === from && link.to === node.id)) return
      this.changeDocument({links: [...this.current.links, {id: planningId(), from, to: node.id}]})
    },
    removeDocument() {
      if (!this.editable || !window.confirm(`Удалить «${this.current.title}»?`)) return
      const documents = this.documents.filter(({id}) => id !== this.current.id)
      this.$emit('change', {...this.content, documents})
      this.activeId = documents[0]?.id ?? null
      this.resetSelection()
    },
    removeLink(id) { this.changeDocument({links: this.current.links.filter((link) => link.id !== id)}) },
    removeSelected() {
      const id = this.selected
      this.changeDocument({nodes: this.current.nodes.filter((node) => node.id !== id),
        links: this.current.links.filter((link) => link.from !== id && link.to !== id)})
      this.selected = null
    },
    removeLastStroke() { this.changeDocument({strokes: this.current.strokes.slice(0, -1)}) },
    point(event) {
      const rect = this.$refs.surface.getBoundingClientRect()
      return [Math.round(event.clientX - rect.left), Math.round(event.clientY - rect.top)]
    },
    beginStroke(event) {
      if (!this.editable || this.mode !== 'pen' || event.button !== 0) return
      this.$refs.surface.setPointerCapture(event.pointerId)
      this.stroke = {color: this.color, points: [this.point(event)]}
      this.paint()
    },
    beginNode(event, node) {
      if (!this.editable || this.mode !== 'select' || event.button !== 0) return
      const [x, y] = this.point(event)
      event.currentTarget.setPointerCapture(event.pointerId)
      this.drag = {id: node.id, offsetX: x - node.x, offsetY: y - node.y, x: node.x, y: node.y, moved: false}
      this.selected = node.id
    },
    movePointer(event) {
      if (this.stroke) {
        this.stroke.points.push(this.point(event))
      } else if (this.drag) {
        const [x, y] = this.point(event)
        this.drag.x = Math.min(this.width - NODE_WIDTH, Math.max(0, x - this.drag.offsetX))
        this.drag.y = Math.min(this.height - NODE_HEIGHT, Math.max(0, y - this.drag.offsetY))
        this.drag.moved = true
      } else return
      this.paint()
    },
    finishPointer() {
      if (this.stroke) this.changeDocument({strokes: [...this.current.strokes, this.stroke]})
      if (this.drag?.moved) {
        const {id, x, y} = this.drag
        this.changeDocument({nodes: this.current.nodes.map((node) => node.id === id ? {...node, x, y} : node)})
      }
      this.cancelPointer()
    },
    cancelPointer() { this.stroke = null; this.drag = null; this.$nextTick(this.paint) },
    position(node) { return this.drag?.id === node.id ? this.drag : node },
    nodeStyle(node) {
      const {x, y} = this.position(node)
      return {left: `${x}px`, top: `${y}px`, width: `${NODE_WIDTH}px`, height: `${NODE_HEIGHT}px`, '--node-fill': this.fills[node.fill] ? node.fill : '#ffffff'}
    },
    paint() {
      const context = this.$refs.canvas?.getContext('2d')
      if (!context || !this.current) return
      context.clearRect(0, 0, this.width, this.height)
      context.lineCap = 'round'
      context.lineJoin = 'round'
      context.lineWidth = 2
      for (const stroke of [...this.current.strokes, ...(this.stroke ? [this.stroke] : [])]) {
        const [first, ...rest] = stroke.points
        context.strokeStyle = stroke.color
        context.beginPath()
        context.moveTo(...first)
        if (!rest.length) context.lineTo(first[0] + 1, first[1])
        for (const point of rest) context.lineTo(...point)
        context.stroke()
      }
      const nodes = new Map(this.current.nodes.map((node) => [node.id, this.position(node)]))
      for (const {from, to} of this.current.links) {
        const a = nodes.get(from)
        const b = nodes.get(to)
        if (a && b) this.paintArrow(context, a, b)
      }
    },
    paintArrow(context, a, b) {
      const dx = b.x - a.x
      const dy = b.y - a.y
      if (!dx && !dy) return
      const horizontal = Math.abs(dx) / NODE_WIDTH >= Math.abs(dy) / NODE_HEIGHT
      const direction = Math.sign(horizontal ? dx : dy)
      const startX = a.x + NODE_WIDTH / 2 + (horizontal ? direction * NODE_WIDTH / 2 : 0)
      const startY = a.y + NODE_HEIGHT / 2 + (horizontal ? 0 : direction * NODE_HEIGHT / 2)
      const x = b.x + NODE_WIDTH / 2 - (horizontal ? direction * NODE_WIDTH / 2 : 0)
      const y = b.y + NODE_HEIGHT / 2 - (horizontal ? 0 : direction * NODE_HEIGHT / 2)
      const angle = horizontal ? (direction > 0 ? 0 : Math.PI) : direction * Math.PI / 2
      context.strokeStyle = '#526681'
      context.beginPath()
      context.moveTo(startX, startY)
      if (horizontal) {
        const middle = (startX + x) / 2
        context.lineTo(middle, startY)
        context.lineTo(middle, y)
      } else {
        const middle = (startY + y) / 2
        context.lineTo(startX, middle)
        context.lineTo(x, middle)
      }
      context.lineTo(x, y)
      for (const offset of [-0.48, 0.48]) {
        context.moveTo(x, y)
        context.lineTo(x - 10 * Math.cos(angle + offset), y - 10 * Math.sin(angle + offset))
      }
      context.stroke()
    },
  },
}
</script>

<style scoped>
.workspace-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 8px; }
.workspace-tools select { width: min(250px, 100%); }
.workspace-tools [aria-pressed="true"] { background: var(--brand-soft); color: var(--brand-fill); }
.color-field { display: inline-flex; gap: 6px; align-items: center; }
.workspace-hint { margin: 0 4px; color: var(--fg-secondary); font-size: 13px; }
.workspace-scroll { height: min(66vh, 715px); overflow: auto; border: 1px solid var(--border); border-radius: 9px; }
.workspace-surface { position: relative; width: 1400px; height: 900px; 
  background: radial-gradient(circle, #cbd2dc 1px, transparent 1px) var(--bg-muted); background-size: 19px 19px; }
.workspace-surface--pen { cursor: crosshair; touch-action: none; }
.workspace-surface--pen .workspace-node { pointer-events: none; }
.workspace-surface canvas { position: absolute; inset: 0; pointer-events: none; }
.workspace-node { position: absolute; display: grid; place-items: center; padding: 5px 12px; border: 1px solid #8797ad;
  border-radius: 7px; color: var(--fg); background: var(--bg); font: inherit; overflow: hidden; cursor: grab; touch-action: none; }
.workspace-node span { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.workspace-node:disabled { opacity: 1; cursor: default; }
.workspace-node--selected { outline: 2px solid var(--brand-fill); outline-offset: 2px; }
.workspace-node[data-shape="ellipse"] { border-radius: 50%; }
.workspace-node[data-shape="diamond"] { clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%); background: #e4ecfc; padding-inline: 25px; }
.workspace-node[data-shape="sticky"] { background: #fff1b8; border-color: #e6cc69; border-radius: 3px; }
.workspace-node[data-shape="text"] { background: var(--bg); border-style: dashed; }
.workspace-links { padding-left: 20px; }
.workspace-links button { margin-left: 8px; }
.workspace-text { width: 100%; }

.workspace-tools { padding: 10px 12px; background: var(--bg); border: 1px solid var(--border); border-radius: 12px; margin-bottom: 12px; }
.workspace-picker { width: min(260px, 100%); }
.workspace-delete { margin-inline-start: auto; color: var(--fg-secondary); }
.workspace-editor-tools { background: var(--bg-head); }
.workspace-editor-tools .btn { height: 32px; border-color: transparent; }
.workspace-editor-tools [aria-pressed="true"] { border-color: var(--brand-line); }
.workspace-empty { display: grid; place-items: center; text-align: center; padding: 42px 20px; border: 1px dashed var(--border-dashed);
  border-radius: 12px; background: var(--bg); color: var(--fg-secondary); }
.workspace-empty svg { width: 28px; height: 28px; color: var(--brand-fill); }
.workspace-empty p { margin: 10px 0 0; }
.workspace-scroll { border-radius: 12px; background: #f3f5f8; }
.workspace-surface { background-color: #f3f5f8; }
.workspace-node { border-color: #a7b6c8; border-radius: 9px; box-shadow: 0 2px 6px #263b591a; font-size: 14px; font-weight: 600; }
.workspace-node[data-shape="sticky"] { border-radius: 7px; }
.workspace-node[data-shape="diamond"].workspace-node--selected { background: #bdcdf8; }
.color-field { padding-inline: 8px; color: var(--fg-secondary); font-size: 13px; }
.color-field input { width: 28px; height: 26px; padding: 2px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg); }
.workspace-links { padding: 10px 14px 10px 32px; background: var(--bg); border: 1px solid var(--border); border-radius: 10px; }
.workspace-text { min-height: 84px; resize: vertical; }
.workspace-node-placeholder { color: var(--fg-muted); }

.workspace-node-input { display: block; box-sizing: border-box; resize: none; text-align: center; cursor: text;
  z-index: 1; outline: 2px solid var(--brand-fill); outline-offset: 2px; overflow: auto; }
.workspace-node-input[data-shape="diamond"] { clip-path: none; }

.workspace--diagram .workspace-layout { display: grid; grid-template-columns: minmax(0, 1fr) 190px; overflow: hidden;
  border: 1px solid var(--border); border-radius: 12px; background: var(--bg); }
.workspace--diagram .workspace-layout:has(.diagram-palette) { grid-template-columns: 152px minmax(0, 1fr) 190px; }
.workspace--diagram .workspace-scroll { min-width: 0; height: clamp(350px, 67vh, 760px); border: 0; border-radius: 0; }
.workspace--diagram .workspace-surface { background-color: #fbfcfe;
  background-image: linear-gradient(#e9edf4 1px, transparent 1px), linear-gradient(90deg, #e9edf4 1px, transparent 1px);
  background-size: 19px 19px; }
.diagram-palette, .diagram-inspector { padding: 14px 12px; min-width: 0; }
.diagram-palette { border-inline-end: 1px solid var(--border); }
.diagram-inspector { border-inline-start: 1px solid var(--border); overflow-wrap: anywhere; }
.diagram-palette h2, .diagram-inspector h2 { margin: 0 0 12px; font-size: 14px; color: var(--fg); text-align: start; }
.diagram-inspector p { color: var(--fg-muted); font-size: 13px; margin: 0; }
.diagram-shapes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.diagram-shape { display: grid; justify-items: center; gap: 7px; padding: 8px 3px; border: 1px solid transparent;
  border-radius: 8px; background: var(--bg-muted); color: var(--fg); font: inherit; font-size: 12px; cursor: grab; }
.diagram-shape:hover { border-color: var(--brand-line); background: var(--brand-soft); }
.diagram-shape-icon { width: 26px; height: 17px; border: 1.5px solid #536a88; border-radius: 3px; background: white; }
.diagram-shape-icon[data-shape="ellipse"] { border-radius: 50%; }
.diagram-shape-icon[data-shape="diamond"] { width: 15px; height: 15px; transform: rotate(45deg); }
.diagram-inspector-controls, .diagram-colors { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.diagram-color { width: 20px; height: 20px; border: 1px solid var(--border); border-radius: 4px; cursor: pointer; }
.diagram-color[aria-pressed="true"] { outline: 1px solid var(--brand-fill); outline-offset: 2px; }
.diagram-links { list-style: none; padding: 0; margin: 12px 0 0; font-size: 13px; }
.diagram-links li { display: grid; justify-items: start; gap: 3px; padding: 8px 0; border-top: 1px solid var(--border); }
.workspace--diagram .workspace-node { border-radius: 4px; border-color: #566d8b; background: var(--node-fill); box-shadow: none; }
.workspace--diagram .workspace-node[data-shape="ellipse"] { border-radius: 50%; }
.workspace--diagram .workspace-node[data-shape="diamond"]:not(.workspace-node-input) {
  border: 0; clip-path: none; isolation: isolate; background: transparent; padding-inline: 33px;
}
.workspace--diagram .workspace-node[data-shape="diamond"]:not(.workspace-node-input)::before,
.workspace--diagram .workspace-node[data-shape="diamond"]:not(.workspace-node-input)::after {
  content: ''; position: absolute; inset: 0; z-index: -1; clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%);
}
.workspace--diagram .workspace-node[data-shape="diamond"]:not(.workspace-node-input)::before { background: #566d8b; }
.workspace--diagram .workspace-node[data-shape="diamond"]:not(.workspace-node-input)::after { inset: 1.5px 3px; background: var(--node-fill); }
@media (max-width: 760px) {
  .workspace--diagram .workspace-layout,
  .workspace--diagram .workspace-layout:has(.diagram-palette) { grid-template-columns: minmax(0, 1fr); }
  .diagram-palette, .diagram-inspector { border-inline: 0; border-block-end: 1px solid var(--border); }
  .diagram-shapes { grid-template-columns: repeat(3, minmax(0, 72px)); }
}
.diagram-shortcuts { display: grid; grid-template-columns: max-content 1fr; gap: 10px 16px; }
.diagram-shortcuts dd { margin: 0; }
.diagram-shortcuts kbd { padding: 2px 6px; border: 1px solid var(--border); border-radius: 4px; background: var(--bg-muted); }
</style>
