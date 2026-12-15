import { planningId } from './planning.js'

export const PG_TYPES = ['smallint', 'integer', 'bigint', 'smallserial', 'serial', 'bigserial', 'numeric', 'real',
    'double precision', 'boolean', 'text', 'varchar', 'char', 'uuid', 'date', 'timestamp', 'timestamptz', 'time', 'json', 'jsonb', 'bytea']

const aliases = { int: 'integer', int4: 'integer', int8: 'bigint', int2: 'smallint', bool: 'boolean',
    'character varying': 'varchar', character: 'char', 'timestamp without time zone': 'timestamp',
    'timestamp with time zone': 'timestamptz', decimal: 'numeric' }
const typePattern = /^(?<base>[a-z][a-z ]*)(?<precision>\(\d+(?:,\d+)?\))?(?<array>\[\])?$/i
const identifier = '(?:"(?:[^"]|"")*"|[a-z_][a-z0-9_$]*)'
const qualified = identifier + '(?:\\s*\\.\\s*' + identifier + ')?'
const regexp = (pattern) => new RegExp(pattern, 'i')
const ident = (word) => word.startsWith('"') ? word.slice(1, -1).replaceAll('""', '"') : word.toLowerCase()
const quote = (word) => '"' + word.replaceAll('"', '""') + '"'
const tableName = (table) => table.schema ? quote(table.schema) + '.' + quote(table.name) : quote(table.name)
const nameParts = (value) => [...value.matchAll(new RegExp(identifier, 'gi'))].map(([word]) => ident(word))
const tableKey = ({schema, name}) => JSON.stringify([schema || 'public', name])
const keys = (value) => splitSql(value, ',').map((word) => {
    if (!regexp('^' + identifier + '$').test(word)) throw new Error('Ожидалось имя столбца: ' + word)
    return ident(word)
})

export function normalizeType(type) {
    const cleaned = type.trim().toLowerCase().replace(/\s*([(),\[\]])\s*/g, '$1').replace(/\s+/g, ' ')
    const match = typePattern.exec(cleaned)
    if (!match) return null
    const base = aliases[match.groups.base] ?? match.groups.base
    return PG_TYPES.includes(base) ? base + (match.groups.precision ?? '') + (match.groups.array ?? '') : null
}

const compatibleType = (type) => normalizeType(type)?.replace(/\(.*?\)/, '')
    .replace(/^(smallserial|serial|bigserial)$/, (name) => ({smallserial: 'smallint', serial: 'integer', bigserial: 'bigint'})[name])

export function inspectSchema(schema) {
    const warnings = []
    const tableKeys = new Set()
    for (const table of schema.tables) {
        if (!table.name.trim() || tableKeys.has(tableKey(table))) warnings.push('Пустое или повторяющееся имя таблицы: ' + table.name)
        tableKeys.add(tableKey(table))
        const names = new Set()
        if (!table.columns.length) warnings.push(table.name + ': добавьте хотя бы один столбец')
        for (const column of table.columns) {
            if (!column.name.trim() || names.has(column.name)) warnings.push(table.name + ': пустое или повторяющееся имя столбца')
            names.add(column.name)
            if (!normalizeType(column.type)) warnings.push(table.name + '.' + column.name + ': неподдерживаемый тип ' + column.type)
        }
    }
    for (const link of schema.links) {
        const source = resolveColumns(schema, link.from)
        const target = resolveColumns(schema, link.to)
        if (!source || !target || source.columns.length !== target.columns.length) {
            warnings.push('Связь с отсутствующей таблицей или столбцом')
            continue
        }
        const label = source.table.name + ' → ' + target.table.name
        if (!isUnique(target.table, link.to.columns)) warnings.push(label + ': целевые поля должны образовывать PK или UNIQUE')
        if (source.columns.some((column, i) => compatibleType(column.type) !== compatibleType(target.columns[i].type))) {
            warnings.push(label + ': типы связанных полей различаются')
        }
    }
    return warnings
}

export function resolveColumns(schema, endpoint) {
    const table = schema.tables.find(({id}) => id === endpoint.table)
    const columns = endpoint.columns.map((id) => table?.columns.find((column) => column.id === id))
    return table && columns.length && columns.every(Boolean) ? {table, columns} : null
}

export function isUnique(table, ids) {
    const primary = table.columns.filter((column) => column.pk).map(({id}) => id)
    return [primary, ...table.uniqueGroups, ...table.columns.filter((column) => column.unique).map(({id}) => [id])]
        .some((group) => group.length === ids.length && ids.every((id) => group.includes(id)))
}

function splitSql(sql, separator) {
    const parts = []
    let buffer = ''
    let depth = 0
    let brackets = 0
    let quoted = ''
    let escapedString = false
    for (let i = 0; i < sql.length; i++) {
        const char = sql[i]
        const next = sql[i + 1]
        if (quoted) {
            buffer += char
            if (escapedString && char === '\\' && next !== undefined) buffer += sql[++i]
            else if (char === quoted && next === quoted) buffer += sql[++i]
            else if (char === quoted) quoted = ''
        } else if (char === '$' && !/[\w$]/.test(sql[i - 1] ?? '')) {
            const tag = /^\$(?:[a-z_][a-z0-9_]*)?\$/i.exec(sql.slice(i))?.[0]
            if (!tag) { buffer += char; continue }
            const end = sql.indexOf(tag, i + tag.length)
            if (end < 0) throw new Error('Незакрытая dollar-кавычка в SQL')
            buffer += sql.slice(i, end + tag.length)
            i = end + tag.length - 1
        } else if (char === '\\' && separator === ';' && !buffer.trim()) {
            const end = sql.indexOf('\n', i)
            parts.push(sql.slice(i, end < 0 ? sql.length : end).trim())
            i = end < 0 ? sql.length : end
        } else if (char === '-' && next === '-') {
            while (i < sql.length && sql[i] !== '\n') i++
            buffer += ' '
        } else if (char === '/' && next === '*') {
            let nested = 1
            i += 2
            while (i < sql.length && nested) {
                if (sql.slice(i, i + 2) === '/*') { nested++; i += 2 }
                else if (sql.slice(i, i + 2) === '*/') { nested--; i += 2 }
                else i++
            }
            if (nested) throw new Error('Незакрытый комментарий SQL')
            i--
            buffer += ' '
        } else if (depth === 0 && brackets === 0 && (typeof separator === 'function' ? separator(sql, i) : char === separator)) {
            if (buffer.trim()) parts.push(buffer.trim())
            buffer = typeof separator === 'function' ? char : ''
        } else {
            if (char === '"' || char === "'") {
                quoted = char
                escapedString = char === "'" && /(?:^|[^\w$])e$/i.test(buffer)
            }
            if (char === '(') depth++
            if (char === '[') brackets++
            if (char === ']' && --brackets < 0) throw new Error('Лишняя закрывающая скобка')
            if (char === ')' && --depth < 0) throw new Error('Лишняя закрывающая скобка')
            buffer += char
        }
    }
    if (quoted || depth || brackets) throw new Error('Незакрытая кавычка или скобка в SQL')
    if (buffer.trim()) parts.push(buffer.trim())
    return parts
}

const references = regexp('^REFERENCES\\s+(' + qualified + ')(?:\\s*\\(([^)]*)\\))?\\s*([\\s\\S]*)$')
const foreign = /^FOREIGN\s+KEY\s*\(([^)]*)\)\s+(REFERENCES\b[\s\S]*)$/i
const constraintName = regexp('^CONSTRAINT\\s+' + identifier + '\\s+')
const defaultExpression = /^(?:'(?:[^']|'')*'|[+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?|true|false|null|current_timestamp|current_date|now\(\)|gen_random_uuid\(\))(?:\s*::\s*(?:[a-z][a-z0-9_]*(?:\[\])?))?(?=\s|$)/i
const relationActions = /^(?:ON\s+(?:DELETE|UPDATE)\s+(?:NO ACTION|RESTRICT|CASCADE|SET NULL|SET DEFAULT)\s*){0,2}$/i


function parseReference(value, fromTable, fromNames, pending, skipped, searchPath) {
    const match = references.exec(value)
    if (!match) throw new Error('Не удалось разобрать REFERENCES')
    const actions = (match[3].match(/ON\s+(?:DELETE|UPDATE)\s+(?:NO ACTION|RESTRICT|CASCADE|SET NULL|SET DEFAULT)/gi) ?? []).join(' ')
    const extra = match[3].replace(/ON\s+(?:DELETE|UPDATE)\s+(?:NO ACTION|RESTRICT|CASCADE|SET NULL|SET DEFAULT)/gi, '').trim()
    if (extra) skipped.push({sql: value, reason: 'Параметры внешнего ключа: ' + extra})
    pending.push({fromTable, fromNames, toName: nameParts(match[1]), toNames: match[2] ? keys(match[2]) : null, actions, searchPath})
}

function columnIds(table, names) {
    return names.map((name) => {
        const column = table.columns.find((item) => item.name === name)
        if (!column) throw new Error('Столбец не найден: ' + table.name + '.' + name)
        return column.id
    })
}

// Границы параметров столбца ищем вне скобок и SQL-строк.
const columnBoundary = (sql, i) => i > 0 && /\s/.test(sql[i - 1])
    && /^(?:PRIMARY\s+KEY|NOT\s+NULL|NULL|UNIQUE|REFERENCES|DEFAULT|CHECK|CONSTRAINT|COLLATE|GENERATED|STORAGE|COMPRESSION)\b/i.test(sql.slice(i))
    && !/(?:\bNOT|\bSET|\bDEFAULT|\bBY)\s*$/i.test(sql.slice(0, i))

export function importSql(sql) {
    const tables = []
    const pending = []
    const deferred = []
    const primaryOrders = new Map()
    const skipped = []
    const report = (sql, reason) => skipped.push({sql, reason})
    let searchPath = ['public']

    function findTable(parts, paths) {
        const [name, schema] = [...parts].reverse()
        const candidates = tables.filter((table) => table.name === name)
        for (const candidate of schema ? [schema] : paths) {
            const match = candidates.find((table) => (table.schema || 'public') === candidate)
            if (match) return match
        }
        throw new Error('Таблица не найдена в SQL: ' + parts.join('.'))
    }

    function addColumn(table, definition, paths) {
        const column = regexp('^(' + identifier + ')\\s+([\\s\\S]+)$').exec(definition)
        if (!column) throw new Error('Не удалось разобрать объявление столбца')
        const [rawType, ...clauses] = splitSql(column[2], columnBoundary)
        if (!rawType) throw new Error('Отсутствует тип столбца')
        const type = normalizeType(rawType) ?? rawType
        const field = {id: planningId(), name: ident(column[1]), type, pk: false, unique: false, required: false}
        if (table.columns.some(({name}) => name === field.name)) throw new Error('Повторяющийся столбец: ' + field.name)
        table.columns.push(field)
        for (const clause of clauses) {
            if (/^PRIMARY\s+KEY\b/i.test(clause)) field.pk = true
            else if (/^NOT\s+NULL\b/i.test(clause)) field.required = true
            else if (/^UNIQUE\b/i.test(clause)) field.unique = true
            else if (/^REFERENCES\b/i.test(clause)) {
                try { parseReference(clause, table, [field.name], pending, skipped, paths) }
                catch (error) { report(clause, error.message) }
            } else if (/^DEFAULT\s+/i.test(clause)) {
                const value = clause.replace(/^DEFAULT\s+/i, '')
                if (defaultExpression.exec(value)?.[0] === value) field.defaultValue = value
                else report(clause, 'DEFAULT не перенесён')
            } else if (!/^(?:NULL|CONSTRAINT\s+)/i.test(clause)) report(clause, 'Свойство столбца не перенесено')
        }
    }

    const createTable = regexp('^CREATE\\s+(?:(?:UNLOGGED|TEMPORARY|TEMP)\\s+)?TABLE\\s+(?:IF NOT EXISTS\\s+)?(' + qualified + ')\\s*\\(([\\s\\S]*?)\\)((?:\\s+(?:TABLESPACE\\s+' + identifier + '|WITH\\s*\\([^)]*\\)|PARTITION\\s+BY\\s+[\\s\\S]+))*)$')
    const alterTable = regexp('^ALTER\\s+TABLE\\s+(?:IF EXISTS\\s+)?(?:ONLY\\s+)?(' + qualified + ')\\s+([\\s\\S]+)$')

    for (const statement of splitSql(sql, ';')) {
        const path = /^SET\s+(?:LOCAL\s+|SESSION\s+)?search_path\s*(?:TO|=)\s*(.+)$/is.exec(statement)
        if (path) {
            searchPath = splitSql(path[1], ',').filter((name) => regexp('^' + identifier + '$').test(name))
                .map(ident).filter((name) => name !== '$user')
            if (!searchPath.length) searchPath = ['public']
            report(statement, 'Использован при разрешении имён')
            continue
        }
        const create = createTable.exec(statement)
        if (!create) {
            const alter = alterTable.exec(statement)
            if (alter) {
                for (const action of splitSql(alter[2], ',')) {
                    deferred.push({name: nameParts(alter[1]), definition: action, alter: true, searchPath})
                }
            } else report(statement, /^CREATE\s+TABLE\b/i.test(statement) ? 'Форма CREATE TABLE не поддерживается' : 'Команда не входит в ER-схему')
            continue
        }
        const [name, explicitSchema] = nameParts(create[1]).reverse()
        const schema = explicitSchema ?? (searchPath[0] === 'public' ? '' : searchPath[0])
        const table = {id: planningId(), schema, name, columns: [], uniqueGroups: [], x: 30 + tables.length % 3 * 330, y: 30}
        if (tables.some((item) => tableKey(item) === tableKey(table))) {
            report(statement, 'Повторяющаяся таблица')
            continue
        }
        tables.push(table)
        if (create[3]?.trim()) report(name + ': ' + create[3].trim(), 'Параметры хранения или секционирования не перенесены')
        for (const definition of splitSql(create[2], ',')) {
            const rule = definition.replace(constraintName, '')
            if (/^(PRIMARY\s+KEY|UNIQUE\b|FOREIGN\s+KEY|CHECK\s*\(|EXCLUDE\b|LIKE\b)/i.test(rule)) {
                deferred.push({table, definition: rule, searchPath})
            } else {
                try { addColumn(table, definition, searchPath) }
                catch (error) { report(table.name + ': ' + definition, error.message) }
            }
        }
    }
    if (!tables.length) throw new Error('В SQL нет поддерживаемых определений CREATE TABLE' + (skipped.length ? '. ' + skipped[0].sql.slice(0, 100) : ''))

    const constraints = []
    for (const rule of deferred) {
        try {
            if (!rule.alter) { constraints.push(rule); continue }
            const add = /^ADD\s+([\s\S]+)$/i.exec(rule.definition)
            if (!add) { report(rule.name.join('.') + ': ' + rule.definition, 'Действие ALTER TABLE не перенесено'); continue }
            const table = findTable(rule.name, rule.searchPath)
            const definition = add[1].replace(constraintName, '')
            if (/^(PRIMARY\s+KEY|UNIQUE\b|FOREIGN\s+KEY|CHECK\s*\(|EXCLUDE\b)/i.test(definition)) {
                constraints.push({...rule, table, definition})
            } else addColumn(table, definition.replace(/^(?:COLUMN\s+)?(?:IF\s+NOT\s+EXISTS\s+)?/i, ''), rule.searchPath)
        } catch (error) { report(rule.definition, error.message) }
    }
    for (const {table, definition, searchPath: paths} of constraints) {
        try {
            const unique = /^(PRIMARY\s+KEY|UNIQUE)\s*\(([^)]*)\)\s*([\s\S]*)$/i.exec(definition)
            const fk = foreign.exec(definition)
            if (unique) {
                const ids = columnIds(table, keys(unique[2]))
                if (/^PRIMARY/i.test(unique[1])) {
                    primaryOrders.set(table.id, ids)
                    table.columns.forEach((column) => { column.pk = ids.includes(column.id) })
                }
                else table.uniqueGroups.push(ids)
                if (unique[3]) report(definition, 'Дополнительные параметры ключа не перенесены')
            } else if (fk) parseReference(fk[2], table, keys(fk[1]), pending, skipped, paths)
            else report(definition, 'Ограничение не входит в ER-схему')
        } catch (error) { report(definition, error.message) }
    }

    let rowY = 30
    for (let index = 0; index < tables.length; index += 3) {
        const row = tables.slice(index, index + 3)
        row.forEach((table) => { table.y = rowY })
        rowY += 120 + 28 * Math.max(...row.map((table) => table.columns.length))
    }
    const links = []
    for (const link of pending) {
        try {
            const target = findTable(link.toName, link.searchPath)
            const columns = link.toNames ? columnIds(target, link.toNames)
                : primaryOrders.get(target.id) ?? target.columns.filter(({pk}) => pk).map(({id}) => id)
            if (columns.length !== link.fromNames.length) throw new Error('Не совпадает число столбцов внешнего и целевого ключа')
            links.push({id: planningId(), from: {table: link.fromTable.id, columns: columnIds(link.fromTable, link.fromNames)},
                to: {table: target.id, columns}, actions: link.actions})
        } catch (error) {
            report(link.fromTable.name + ' (' + link.fromNames.join(', ') + ') REFERENCES ' + link.toName.join('.'), error.message)
        }
    }
    return {tables, links, skipped}
}

export function exportSql(schema) {
    const warnings = inspectSchema(schema)
    if (warnings.length) throw new Error(warnings.join('\n'))
    const ddl = []
    const schemas = new Set(schema.tables.map((table) => table.schema).filter((name) => name && name !== 'public'))
    for (const name of schemas) ddl.push('CREATE SCHEMA IF NOT EXISTS ' + quote(name) + ';')
    for (const table of schema.tables) {
        const definitions = table.columns.map((column) => quote(column.name) + ' ' + normalizeType(column.type)
            + (column.required ? ' NOT NULL' : '') + (column.unique ? ' UNIQUE' : '')
            + (column.defaultValue && defaultExpression.exec(column.defaultValue)?.[0] === column.defaultValue ? ' DEFAULT ' + column.defaultValue : ''))
        const primary = table.columns.filter((column) => column.pk)
        if (primary.length) definitions.push('PRIMARY KEY (' + primary.map((column) => quote(column.name)).join(', ') + ')')
        for (const group of table.uniqueGroups) {
            definitions.push('UNIQUE (' + group.map((id) => quote(table.columns.find((column) => column.id === id).name)).join(', ') + ')')
        }
        ddl.push('CREATE TABLE ' + tableName(table) + ' (\n    ' + definitions.join(',\n    ') + '\n);')
    }
    for (const link of schema.links) {
        const source = resolveColumns(schema, link.from)
        const target = resolveColumns(schema, link.to)
        const actions = link.actions && relationActions.test(link.actions) ? ' ' + link.actions : ''
        ddl.push('ALTER TABLE ' + tableName(source.table) + ' ADD FOREIGN KEY (' + source.columns.map((column) => quote(column.name)).join(', ')
            + ') REFERENCES ' + tableName(target.table) + ' (' + target.columns.map((column) => quote(column.name)).join(', ') + ')' + actions + ';')
    }
    return ddl.join('\n\n')
}
