type JsonObject = Record<string, unknown>;

const object = (value: unknown): value is JsonObject => !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === 'string';
const key = (value: unknown): value is string => text(value) && value.length > 0 && value.length <= 64;
const integer = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value);
const date = (value: unknown): value is string => text(value) && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value));

export function validRoadmap(content: JsonObject): boolean {
    const {lanes = [], entries = []} = content;
    if (!Array.isArray(lanes) || !Array.isArray(entries)) return false;
    if (!lanes.every((lane: unknown) => object(lane) && key(lane.id) && text(lane.title))) return false;
    const ids = new Set(lanes.map((lane: JsonObject) => lane.id));
    return entries.every((entry: unknown) => object(entry) && key(entry.id) && ids.has(entry.laneId)
        && text(entry.title) && text(entry.goal) && date(entry.start)
        && (entry.kind === 'milestone' || (entry.kind === 'initiative' && date(entry.end) && entry.end >= entry.start))
        && ['planned', 'active', 'risk', 'done'].includes(String(entry.status))
        && (entry.owner === null || integer(entry.owner))
        && Array.isArray(entry.tasks) && entry.tasks.every((number: unknown) => integer(number) && number > 0));
}

function validCanvas(document: unknown, board: boolean): boolean {
    if (!object(document) || !key(document.id) || !text(document.title)) return false;
    const {nodes, links, strokes} = document;
    if (!Array.isArray(nodes) || !Array.isArray(links) || !Array.isArray(strokes)) return false;
    const kinds = board ? ['sticky', 'text'] : ['rectangle', 'diamond', 'ellipse'];
    if (!nodes.every((node: unknown) => object(node) && key(node.id) && text(node.text)
        && kinds.includes(String(node.kind)) && integer(node.x) && integer(node.y))) return false;
    if ((board && links.length) || (!board && strokes.length)) return false;
    const ids = new Set(nodes.map((node: JsonObject) => node.id));
    return links.every((link: unknown) => object(link) && key(link.id) && ids.has(link.from) && ids.has(link.to) && link.from !== link.to)
        && strokes.every((stroke: unknown) => object(stroke) && text(stroke.color) && /^#[0-9a-f]{6}$/i.test(stroke.color)
            && Array.isArray(stroke.points) && stroke.points.length > 0
            && stroke.points.every((point: unknown) => Array.isArray(point) && point.length === 2 && point.every(integer)));
}

function validEndpoint(value: unknown): boolean {
    return object(value) && key(value.table) && Array.isArray(value.columns)
        && value.columns.length > 0 && value.columns.every(key);
}

function validErDiagram(value: unknown): boolean {
    if (!object(value) || !key(value.id) || !text(value.title) || !Array.isArray(value.tables) || !Array.isArray(value.links)) return false;
    return value.tables.every((table: unknown) => object(table) && key(table.id) && text(table.name) && text(table.schema)
        && integer(table.x) && integer(table.y) && Array.isArray(table.columns) && Array.isArray(table.uniqueGroups)
        && table.uniqueGroups.every((group: unknown) => Array.isArray(group) && group.length > 0 && group.every(key))
        && table.columns.every((column: unknown) => object(column) && key(column.id) && text(column.name) && text(column.type)
            && typeof column.pk === 'boolean' && typeof column.unique === 'boolean' && typeof column.required === 'boolean'
            && (column.defaultValue === undefined || text(column.defaultValue))))
        && value.links.every((link: unknown) => object(link) && key(link.id) && validEndpoint(link.from)
            && validEndpoint(link.to) && (link.actions === undefined || text(link.actions)));
}

export function validWorkspace(content: JsonObject, board: boolean): boolean {
    const {documents = [], erDiagrams = []} = content;
    return Array.isArray(documents) && documents.every((document: unknown) => validCanvas(document, board))
        && Array.isArray(erDiagrams) && (board ? !erDiagrams.length : erDiagrams.every(validErDiagram));
}
