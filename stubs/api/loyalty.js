const day = 86400000
function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(new Date())
}

function birthdayWindow(birthday, date) {
  if (!birthday) return null
  const year = Number(date.slice(0, 4))
  for (const y of [year - 1, year, year + 1]) {
    const iso = y + birthday.slice(4)
    const time = Date.parse(iso)
    // A leap-day birthday falls on February 28 in ordinary years.
    const anniversary = new Date(time).toISOString().startsWith(iso) ? time : time - day
    if (Date.parse(date) > anniversary + 7 * day) continue
    const format = offset => new Date(anniversary + offset * day).toISOString().slice(0, 10)
    return { year: y, from: format(-7), until: format(7) }
  }
}

function membership(birthday, date, completed, spent) {
  const gift = birthdayWindow(birthday, date)
  const [level, discount, next] = completed >= 10 ? ['Gold', 10, null]
    : completed >= 3 ? ['Silver', 5, 10] : ['Classic', 0, 3]
  const points = gift && gift.from <= date ? Math.max(0, 3000 - spent(gift.year)) : 0
  return { level, discount, completed, next, gift, points }
}

module.exports = { membership, today }
