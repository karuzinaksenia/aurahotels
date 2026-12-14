// Pure data only. This module runs both in the browser and in Node.
function enabled(flag) {
  return flag?.on !== false && !['false', '0', 'off'].includes(String(flag?.value).trim().toLowerCase())
}

function policyFor(flags = {}, config = {}) {
  const number = (key, fallback, min, max) => {
    const raw = config[key]
    const n = Number(raw)
    return /^\d+$/.test(String(raw)) && Number.isSafeInteger(n) && n >= min && n <= max ? n : fallback
  }
  const loyaltyProgram = enabled(flags.loyaltyProgram)
  return {
    aiagent: enabled(flags.aiagent ?? flags.aiConcierge),
    loyaltyProgram,
    birthdayBonus: loyaltyProgram && enabled(flags.birthdayBonus),
    hotelReviews: enabled(flags.hotelReviews),
    booking: enabled(flags.booking),
    supportChat: enabled(flags.supportChat),
    birthdayBonusAmount: number('birthdayBonusAmount', 3000, 1, 100000),
    birthdayDaysBefore: number('birthdayDaysBefore', 7, 0, 31),
    birthdayDaysAfter: number('birthdayDaysAfter', 7, 0, 31),
  }
}

module.exports = { policyFor }
