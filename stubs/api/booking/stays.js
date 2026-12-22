const { db, postgres } = require('../db/database')
const { today } = require('../profile/loyalty')

// Includes old approvals and check-ins already holding inventory in the database.
const holds = new Set(['pending', 'confirmed', 'checkedIn'])
const released = new Set(['cancelled', 'rejected'])
// Aura owns reservations only. The end of the booked dates is not evidence
// of attendance. Compute it on read, including for old records without a status.
function unpack(row, date = today()) {
  const b = JSON.parse(row.details)
  let status = b.status
  if (row.cancelled || released.has(status)) {
    status = status === 'rejected' ? 'rejected' : 'cancelled'
  } else if (!status || holds.has(status)) {
    status = b.checkOut <= date ? 'completed' : 'confirmed'
  }
  return { ...b, status, cancelled: released.has(status) }
}

function cancelDeadline(checkIn) {
  // 14:00 Moscow time on the day before arrival.
  return new Date(Date.parse(checkIn + 'T14:00:00+03:00') - 86400000).toISOString()
}

function forGuest(b) {
  const cancelUntil = cancelDeadline(b.checkIn)
  const canCancel = b.status === 'confirmed' && Date.now() <= Date.parse(cancelUntil)
  return { ...b, cancelUntil, canCancel }
}

function actions(b, date = today()) {
  return b.status === 'confirmed' && date < b.checkIn ? ['cancelled'] : []
}

async function lockHotel(id) {
  // Same transaction-scoped lock for availability, price edits and status changes.
  // SQLite starts a serialised BEGIN IMMEDIATE in atomic().
  if (postgres) await db.prepare('SELECT pg_advisory_xact_lock(810, hashtext(?))').get(id)
}

async function save(b) {
  await db.prepare('UPDATE bookings SET details=?, cancelled=? WHERE id=?')
    .run(JSON.stringify(b), released.has(b.status) ? 1 : 0, b.id)
}

async function load(id, owner) {
  const row = await db.prepare('SELECT * FROM bookings WHERE id=?' + (postgres ? ' FOR UPDATE' : '')).get(id)
  if (!row || (owner && row.owner !== owner)) return null
  return unpack(row)
}

async function active(from, until, hotel) {
  const filter = hotel ? ' AND ' + require('../catalog/catalogue-index').bookingHotel + '=?' : ''
  const rows = await db.prepare('SELECT details FROM bookings WHERE cancelled=0 AND departure>?' + filter)
    .all(from, ...(hotel ? [hotel] : []))
  return rows.map(row => JSON.parse(row.details)).filter(b => (!until || b.checkIn < until) && holds.has(b.status ?? 'confirmed'))
}

// Number occupied on the busiest night, rather than total intersecting stays.
// Checkout is exclusive, so a departure and arrival may share a date.
function peak(bookings, hotelId, room, from, until) {
  const events = new Map()
  function change(date, n) { events.set(date, (events.get(date) ?? 0) + n) }
  for (const b of bookings) {
    if (b.hotelId !== hotelId || b.checkOut <= from || (until && b.checkIn >= until)) continue
    if (b.roomId ? b.roomId !== room.id : b.roomName && b.roomName.ru !== room.name.ru) continue
    change(b.checkIn < from ? from : b.checkIn, 1)
    change(b.checkOut, -1)
  }
  let max = 0, occupied = 0
  for (const day of [...events.keys()].sort()) {
    occupied += events.get(day)
    max = Math.max(max, occupied)
  }
  return max
}

function free(bookings, hotelId, room, from, until) {
  return room.closed ? 0 : Math.max(0, room.stock - peak(bookings, hotelId, room, from, until))
}

module.exports = { unpack, forGuest, actions, lockHotel, save, load, active, peak, free }
