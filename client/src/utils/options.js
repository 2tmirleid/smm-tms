/** Подписи { значение: 'Текст' } → варианты для SelectField; keys — какие и в каком порядке */
export const optionsOf = (labels, keys = Object.keys(labels), hints = {}) =>
    keys.map((value) => ({ value, label: labels[value], hint: hints[value] }))
