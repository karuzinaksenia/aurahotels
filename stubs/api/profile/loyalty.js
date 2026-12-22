const defaults = require('../platform/feature-policy').policyFor()
const day = 86400000
function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(new Date())
}

function birthdayWindow(birthday, date, before, after) {
  if (!birthday) return null
  const year = Number(date.slice(0, 4))
  for (const y of [year - 1, year, year + 1]) {
    const iso = y + birthday.slice(4)
    const time = Date.parse(iso)
    // A leap-day birthday falls on February 28 in ordinary years.
    const anniversary = new Date(time).toISOString().startsWith(iso) ? time : time - day
    if (Date.parse(date) > anniversary + after * day) continue
    const format = offset => new Date(anniversary + offset * day).toISOString().slice(0, 10)
    return { year: y, from: format(-before), until: format(after) }
  }
}

function membership(birthday, date, completed, spent, policy = defaults) {
  const gift = policy.birthdayBonus ? birthdayWindow(birthday, date, policy.birthdayDaysBefore, policy.birthdayDaysAfter) : null
  const [level, discount, next] = completed >= 10 ? ['Gold', 10, null]
    : completed >= 3 ? ['Silver', 5, 10] : ['Classic', 0, 3]
  const points = gift && gift.from <= date ? Math.max(0, policy.birthdayBonusAmount - spent(gift.year)) : 0
  return {
    level, discount: policy.loyaltyProgram ? discount : 0, completed, next, gift, points,
    enabled: policy.loyaltyProgram,
    birthday: policy.birthdayBonus ? {
      amount: policy.birthdayBonusAmount, before: policy.birthdayDaysBefore, after: policy.birthdayDaysAfter,
    } : null,
  }
}

module.exports = { membership, today }
