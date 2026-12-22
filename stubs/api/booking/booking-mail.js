// One delivery job per booking. Never send from inside the booking transaction.
const { z } = require('zod')
const schema = `
  CREATE TABLE IF NOT EXISTS booking_mail (
    booking_id TEXT PRIMARY KEY REFERENCES bookings(id) ON DELETE CASCADE,
    state TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, next_at BIGINT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS booking_mail_ready ON booking_mail(state,next_at);
`

function configured() {
  return !!process.env.RESEND_API_KEY?.trim() && z.string().email().safeParse(process.env.AURA_MAIL_FROM).success
}

const { message } = require('./booking-confirmation')

async function enqueue(db, id) {
  if (!configured()) return 'off'
  await db.prepare("INSERT INTO booking_mail(booking_id,state,next_at) VALUES(?,'queued',?)").run(id, Date.now())
  return 'queued'
}

async function deliver(email, booking) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json',
      'Idempotency-Key': 'aura-booking/' + booking.id,
    },
    body: JSON.stringify({ from: process.env.AURA_MAIL_FROM, to: [email], ...message(booking) }),
  })
  if (!response.ok || !(await response.json()).id) throw Error('Mail service did not accept the message')
}

// Claim briefly, release the DB connection before HTTP. A crashed worker's lease
// expires after a minute. Retries reuse the provider's idempotency key.
async function processNext({ db, atomic, postgres }, send = deliver, now = Date.now()) {
  const job = await atomic(async () => {
    const row = await db.prepare(`SELECT booking_id,attempts,next_at FROM booking_mail
      WHERE state='queued' ORDER BY next_at LIMIT 1${postgres ? ' FOR UPDATE SKIP LOCKED' : ''}`).get()
    if (!row || Number(row.next_at) > now) return row
    await db.prepare('UPDATE booking_mail SET attempts=attempts+1,next_at=? WHERE booking_id=?')
      .run(now + 60000, row.booking_id)
    return { ...row, claimed: true }
  })
  if (!job) return null
  if (!job.claimed) return Number(job.next_at) - now
  const row = await db.prepare('SELECT b.details,b.cancelled,g.email FROM bookings b JOIN guests g ON g.id=b.owner WHERE b.id=?').get(job.booking_id)
  if (!row) return 600 // Booking deleted after the claim, job removed by cascade.
  const booking = JSON.parse(row.details)
  let state = 'skipped'
  const attempt = job.attempts + 1
  if (!row.cancelled && booking.status === 'confirmed' && now - Date.parse(booking.createdAt) < 23 * 3600000 && attempt <= 5) {
    try {
      await send(row.email, booking)
      state = 'accepted'
    } catch {
      state = attempt < 5 ? 'queued' : 'failed'
    }
  }
  await db.prepare('UPDATE booking_mail SET state=?,next_at=? WHERE booking_id=? AND attempts=?')
    .run(state, now + 30000 * 2 ** Math.min(attempt - 1, 4), job.booking_id, attempt)
  return 600
}

let timer, running = false, requested = false
function wake(delay = 0) {
  if (!configured()) return
  if (running) { requested = true; return }
  clearTimeout(timer)
  timer = setTimeout(async () => {
    running = true
    let next
    try {
      next = await processNext(require('../db/database'))
    } catch {
      console.error('Aura booking email queue unavailable')
      next = 60000
    }
    running = false
    if (requested || next !== null) wake(requested ? 0 : next)
    requested = false
  }, delay)
  timer.unref()
}
module.exports = { schema, configured, enqueue, wake, processNext, message }
