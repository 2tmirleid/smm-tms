// plural(3, ['участник', 'участника', 'участников']) → «участника»
export function plural(count, [one, few, many]) {
    const mod10 = count % 10
    const mod100 = count % 100
    if (mod10 === 1 && mod100 !== 11) return one
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
    return many
}

export const membersLabel = (count) => `${count} ${plural(count, ['участник', 'участника', 'участников'])}`

// Пока админ не заполнил имя и фамилию, показываем почту
export function fullName(user) {
    return [user.name, user.surname].filter(Boolean).join(' ') || user.email
}

// «Мария П.» — когда места мало, как «изменён … Марией П.» в макете J2
export function shortName(user) {
    if (!user.name) return fullName(user)
    return user.surname ? `${user.name} ${user.surname[0]}.` : user.name
}

export function initials(user) {
    const letters = [user.name?.[0], user.surname?.[0]].filter(Boolean).join('') || user.email[0]
    return letters.toUpperCase()
}
