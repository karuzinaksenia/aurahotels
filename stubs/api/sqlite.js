const native = require('node:module').isBuiltin('node:sqlite')
const { DatabaseSync } = native ? require('node:sqlite') : require('./sqlite-compat')
const { existsSync, mkdirSync, readdirSync, readFileSync } = require('node:fs')
const { resolve } = require('node:path')

const directory = resolve(process.env.AURA_DATA_DIR || resolve(__dirname, '../../.aura-data'))
mkdirSync(directory, { recursive: true, mode: 0o700 })
const db = new DatabaseSync(resolve(directory, 'aura.sqlite'))

function atomic(callback) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const value = callback()
    db.exec('COMMIT')
    return value
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

db.exec(`
  PRAGMA busy_timeout=5000;
  PRAGMA journal_mode=${native ? 'WAL' : 'DELETE'};
  PRAGMA foreign_keys=ON;
  CREATE TABLE IF NOT EXISTS hotel_settings (id TEXT PRIMARY KEY, settings TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS stay_upgrade (id INTEGER PRIMARY KEY, day TEXT NOT NULL);
  INSERT INTO stay_upgrade(id,day) VALUES(1,'${require('./loyalty').today()}') ON CONFLICT(id) DO NOTHING;
  CREATE TABLE IF NOT EXISTS guests (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    salt TEXT NOT NULL, passwordHash TEXT NOT NULL, name TEXT NOT NULL,
    birthday TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '', avatar TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS admins (emailHash TEXT PRIMARY KEY, salt TEXT NOT NULL, passwordHash TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS invitations (hash TEXT PRIMARY KEY, emailHash TEXT NOT NULL, expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions (
    hash TEXT PRIMARY KEY, role TEXT NOT NULL, owner TEXT NOT NULL, expires INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS expiry ON sessions(expires);
  CREATE TABLE IF NOT EXISTS favorites (
    owner TEXT REFERENCES guests(id), hotel TEXT NOT NULL, PRIMARY KEY(owner, hotel)
  );
  CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY, owner TEXT REFERENCES guests(id), details TEXT NOT NULL,
    departure TEXT NOT NULL, bonusYear INTEGER, spent INTEGER NOT NULL, cancelled INTEGER NOT NULL DEFAULT 0
  );
  ${require('./booking-mail').schema}
  CREATE INDEX IF NOT EXISTS booking_dates ON bookings(cancelled,departure);
  CREATE INDEX IF NOT EXISTS booking_owner ON bookings(owner, cancelled, departure);
`)

// Previous versions stored guest records and per-admin password hashes in JSON.
atomic(() => {
  const file = resolve(directory, 'accounts.json')
  if (existsSync(file)) {
    const insert = db.prepare('INSERT INTO guests(id,email,salt,passwordHash,name) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING')
    for (const g of JSON.parse(readFileSync(file, 'utf8'))) insert.run(g.id, g.email, g.salt, g.passwordHash, g.name)
  }
  const admins = resolve(directory, 'admins')
  if (existsSync(admins)) {
    const insert = db.prepare('INSERT INTO admins VALUES(?,?,?) ON CONFLICT(emailHash) DO NOTHING')
    for (const name of readdirSync(admins).filter(name => /^[a-f0-9]{64}\.json$/.test(name))) {
      const row = JSON.parse(readFileSync(resolve(admins, name), 'utf8'))
      insert.run(name.slice(0, 64), row.salt, row.passwordHash)
    }
  }
})


// A transaction can span several awaited SQL statements. Queue other statements
// until it commits so unrelated requests never join the same SQLite transaction.
const { AsyncLocalStorage } = require('node:async_hooks')
const active = new AsyncLocalStorage()
let tail = Promise.resolve()
function schedule(action) {
  if (active.getStore()) return action()
  const work = tail.then(action)
  tail = work.catch(() => {})
  return work
}
async function transaction(callback) {
  return schedule(async () => {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = await active.run(true, callback)
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  })
}
function prepare(sql) {
  return Object.fromEntries(['run', 'all', 'get'].map(method => [
    method, (...values) => schedule(() => db.prepare(sql)[method](...values))
  ]))
}
module.exports = { db: { prepare, close: () => db.close() }, atomic: transaction, postgres: false }
