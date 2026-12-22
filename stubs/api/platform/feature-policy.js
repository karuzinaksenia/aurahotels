// Shared by the FireApp client and the API. Only the server awards points.
const MAX_BONUS = 1000000

function enabled(flag, published) {
  // BroJS can omit disabled rows. A saved value is not a switch.
  if (flag == null) return !published
  if (typeof flag === 'object' && 'on' in flag) return flag.on === true
  if (published) return false
  // Older exports can have just a scalar or a value property.
  return ['true', '1', 'on'].includes(String(flag?.value ?? flag).trim().toLowerCase())
}

function parameters(flag) {
  const value = flag?.value
  try {
    const data = typeof value === 'string' ? JSON.parse(value) : value
    if (data && typeof data === 'object' && !Array.isArray(data)) return data
  } catch { /* Invalid JSON must not change the switch or break the page. */ }
  return {}
}

function policyFor(flags = {}, config = {}, published = false) {
  const loyaltyProgram = enabled(flags.loyaltyProgram, published)
  const birthdayBonus = loyaltyProgram && enabled(flags.birthdayBonus, published)
  const sources = [
    birthdayBonus && parameters(flags.birthdayBonus),
    loyaltyProgram && parameters(flags.loyaltyProgram),
    config,
  ]
  const number = (key, fallback, min, max) => {
    for (const source of sources) {
      if (!source || !Object.hasOwn(source, key)) continue
      const raw = source[key]
      if (typeof raw !== 'number' && !(typeof raw === 'string' && /^\d+$/.test(raw))) continue
      const n = Number(raw)
      if (Number.isSafeInteger(n) && n >= min && n <= max) return n
    }
    return fallback
  }
  const aiagent = enabled(published ? flags.aiagent : flags.aiagent ?? flags.aiConcierge, published)
  const supportChat = enabled(flags.supportChat, published)
  return {
    aiagent, loyaltyProgram, birthdayBonus, supportChat,
    chatAvailable: aiagent && supportChat,
    hotelReviews: enabled(flags.hotelReviews, published),
    booking: enabled(flags.booking, published),
    birthdayBonusAmount: number('birthdayBonusAmount', 3000, 1, MAX_BONUS),
    birthdayDaysBefore: number('birthdayDaysBefore', 7, 0, 31),
    birthdayDaysAfter: number('birthdayDaysAfter', 7, 0, 31),
  }
}

module.exports = { policyFor, MAX_BONUS }
