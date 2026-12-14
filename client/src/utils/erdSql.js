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
    let quoted = ''
    for (let i = 0; i < sql.length; i++) {
        const char = sql[i]
        const next = sql[i + 1]
        if (quoted) {
            buffer += char
            if (char === quoted && next === quoted) buffer += sql[++i]
            else if (char === quoted) quoted = ''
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
        } else if (char === separator && depth === 0) {
            if (buffer.trim()) parts.push(buffer.trim())
            buffer = ''
        } else {
            if (char === '"' || char === "'") quoted = char
            if (char === '(') depth++
            if (char === ')' && --depth < 0) throw new Error('Лишняя закрывающая скобка')
            buffer += char
        }
    }
    if (quoted || depth) throw new Error('Незакрытая кавычка или скобка в SQL')
    if (buffer.trim()) parts.push(buffer.trim())
    return parts
}

const references = regexp('^REFERENCES\\s+(' + qualified + ')\\s*\\(([^)]*)\\)\\s*(.*)$')
const foreign = /^FOREIGN\s+KEY\s*\(([^)]*)\)\s+(REFERENCES\b[\s\S]*)$/i
const constraintName = regexp('^CONSTRAINT\\s+' + identifier + '\\s+')
const defaultExpression = /^(?:'(?:[^']|'')*'|[+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?|true|false|null|current_timestamp|current_date|now\(\)|gen_random_uuid\(\))(?:\s*::\s*(?:[a-z][a-z0-9_]*(?:\[\])?))?(?=\s|$)/i
const relationActions = /^(?:ON\s+(?:DELETE|UPDATE)\s+(?:NO ACTION|RESTRICT|CASCADE|SET NULL|SET DEFAULT)\s*){0,2}$/i

function parseReference(value, fromTable, fromNames, pending) {
    const match = references.exec(value)
    if (!match || !relationActions.test(match[3])) throw new Error('Неподдерживаемое определение внешнего ключа: ' + value)
    pending.push({fromTable, fromNames, toName: nameParts(match[1]), toNames: keys(match[2]), actions: match[3].trim()})
}

function columnIds(table, names) {
    return names.map((name) => {
        const column = table.columns.find((item) => item.name === name)
        if (!column) throw new Error('Столбец не найден: ' + table.name + '.' + name)
        return column.id
    })
}

export function importSql(sql) {
    const tables = []
    const pending = []
    const deferred = []
    for (const statement of splitSql(sql, ';')) {
        if (regexp('^CREATE\\s+SCHEMA\\s+(?:IF NOT EXISTS\\s+)?' + identifier + '$').test(statement)) continue
        const create = regexp('^CREATE\\s+TABLE\\s+(?:IF NOT EXISTS\\s+)?(' + qualified + ')\\s*\\(([\\s\\S]*)\\)$').exec(statement)
        if (!create) {
            const alter = regexp('^ALTER\\s+TABLE\\s+(?:ONLY\\s+)?(' + qualified + ')\\s+ADD\\s+([\\s\\S]+)$').exec(statement)
            if (!alter) throw new Error('Поддерживаются CREATE TABLE и ALTER TABLE … ADD с ключами: ' + statement.slice(0, 100))
            deferred.push({name: nameParts(alter[1]), definition: alter[2]})
            continue
        }
        const [name, schema = ''] = nameParts(create[1]).reverse()
        const table = {id: planningId(), schema, name, columns: [], uniqueGroups: [],
            x: 30 + tables.length % 3 * 330, y: 30 + Math.floor(tables.length / 3) * 280}
        if (tables.some((item) => tableKey(item) === tableKey(table))) throw new Error('Повторяющаяся таблица: ' + name)
        tables.push(table)
        for (const definition of splitSql(create[2], ',')) {
            const rule = definition.replace(constraintName, '')
            if (/^(PRIMARY\s+KEY|UNIQUE\s*\(|FOREIGN\s+KEY)/i.test(rule)) {
                deferred.push({table, definition: rule})
                continue
            }
            const column = regexp('^(' + identifier + ')\\s+([\\s\\S]+)$').exec(definition)
            const spec = column && /^([\s\S]+?)(?=\s+\b(?:PRIMARY\s+KEY|NOT\s+NULL|NULL|UNIQUE|REFERENCES|DEFAULT|CHECK|CONSTRAINT)\b|$)([\s\S]*)$/i.exec(column[2])
            const type = spec && normalizeType(spec[1])
            if (!type) throw new Error('Неподдерживаемое определение столбца: ' + definition)
            const field = {id: planningId(), name: ident(column[1]), type, pk: false, unique: false, required: false}
            table.columns.push(field)
            let tail = spec[2].trim()
            while (tail) {
                const flag = /^(PRIMARY\s+KEY|NOT\s+NULL|NULL|UNIQUE)\b/i.exec(tail)
                if (flag) {
                    const value = flag[1].toUpperCase().replace(/\s+/g, ' ')
                    if (value === 'PRIMARY KEY') field.pk = true
                    if (value === 'NOT NULL') field.required = true
                    if (value === 'UNIQUE') field.unique = true
                    tail = tail.slice(flag[0].length).trim()
                } else if (/^DEFAULT\s+/i.test(tail)) {
                    const value = tail.replace(/^DEFAULT\s+/i, '')
                    const expression = defaultExpression.exec(value)?.[0]
                    if (!expression) throw new Error('Неподдерживаемое значение DEFAULT: ' + value)
                    field.defaultValue = expression
                    tail = value.slice(expression.length).trim()
                } else if (/^REFERENCES\b/i.test(tail)) {
                    parseReference(tail, table, [field.name], pending)
                    break
                } else if (constraintName.test(tail)) {
                    tail = tail.replace(constraintName, '')
                } else throw new Error('Неподдерживаемое свойство столбца: ' + tail)
            }
        }
    }
    if (!tables.length) throw new Error('В SQL нет определений CREATE TABLE')
    const findTable = (parts, fallback = 'public') => {
        const [name, schema = fallback] = [...parts].reverse()
        const table = tables.find((item) => (item.schema || 'public') === schema && item.name === name)
        if (!table) throw new Error('Таблица не найдена в SQL: ' + schema + '.' + name)
        return table
    }
    for (const rule of deferred) {
        const table = rule.table ?? findTable(rule.name)
        const definition = rule.definition.replace(constraintName, '')
        const unique = /^(PRIMARY\s+KEY|UNIQUE)\s*\((.*)\)$/i.exec(definition)
        const fk = foreign.exec(definition)
        if (unique) {
            const ids = columnIds(table, keys(unique[2]))
            if (/^PRIMARY/i.test(unique[1])) table.columns.forEach((column) => { column.pk = ids.includes(column.id) })
            else table.uniqueGroups.push(ids)
        } else if (fk) parseReference(fk[2], table, keys(fk[1]), pending)
        else throw new Error('Неподдерживаемое ограничение: ' + definition)
    }
    let rowY = 30
    for (let index = 0; index < tables.length; index += 3) {
        const row = tables.slice(index, index + 3)
        row.forEach((table) => { table.y = rowY })
        rowY += 120 + 28 * Math.max(...row.map((table) => table.columns.length))
    }
    const links = pending.map((link) => {
        const target = findTable(link.toName, link.fromTable.schema || 'public')
        return {id: planningId(), from: {table: link.fromTable.id, columns: columnIds(link.fromTable, link.fromNames)},
            to: {table: target.id, columns: columnIds(target, link.toNames)}, actions: link.actions}
    })
    return {tables, links}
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
