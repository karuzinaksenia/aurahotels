const { db } = require('../db/database')
const { membership } = require('./loyalty')
const stays = require('../booking/stays')

async function loyalty(id, birthday, date, policy) {
  const past = await db.prepare('SELECT details FROM bookings WHERE owner=? AND cancelled=0 AND departure<=?').all(id, date)
  const count = past.filter(row => stays.unpack(row, date).status === 'completed').length
  const totals = await db.prepare('SELECT "bonusYear",sum(spent) AS spent FROM bookings WHERE owner=? AND cancelled=0 GROUP BY "bonusYear"').all(id)
  return membership(birthday, date, Number(count), year => Number(totals.find(t => t.bonusYear === year)?.spent ?? 0), policy)
}

module.exports = { loyalty }
