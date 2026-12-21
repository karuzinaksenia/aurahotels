const { Pool } = require('pg')
const { AsyncLocalStorage } = require('node:async_hooks')

// Use a dedicated database for Aura. Bootstrap is idempotent on a cold start.
const schema = `
  CREATE TABLE IF NOT EXISTS hotel_settings (id TEXT PRIMARY KEY, settings TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS stay_upgrade (id INTEGER PRIMARY KEY, day TEXT NOT NULL);
  INSERT INTO stay_upgrade(id,day) VALUES(1,'${require('./loyalty').today()}') ON CONFLICT(id) DO NOTHING;
  CREATE TABLE IF NOT EXISTS guests (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE,
    salt TEXT NOT NULL, "passwordHash" TEXT NOT NULL, name TEXT NOT NULL,
    birthday TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '', avatar TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS admins ("emailHash" TEXT PRIMARY KEY, salt TEXT NOT NULL, "passwordHash" TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS invitations (hash TEXT PRIMARY KEY, "emailHash" TEXT NOT NULL UNIQUE, expires BIGINT NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions (
    hash TEXT PRIMARY KEY, role TEXT NOT NULL, owner TEXT NOT NULL, expires BIGINT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS expiry ON sessions(expires);
  CREATE TABLE IF NOT EXISTS favorites (
    owner TEXT REFERENCES guests(id), hotel TEXT NOT NULL, PRIMARY KEY(owner, hotel)
  );
  CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY, owner TEXT REFERENCES guests(id), details TEXT NOT NULL,
    departure TEXT NOT NULL, "bonusYear" INTEGER, spent INTEGER NOT NULL,
    cancelled INTEGER NOT NULL DEFAULT 0, rowid BIGSERIAL UNIQUE
  );
  ${require('./booking-mail').schema}
  CREATE INDEX IF NOT EXISTS booking_dates ON bookings(cancelled,departure);
  CREATE INDEX IF NOT EXISTS booking_owner ON bookings(owner, cancelled, departure);
  CREATE TABLE IF NOT EXISTS added_hotels (
    id TEXT PRIMARY KEY, details JSONB NOT NULL, photo BYTEA, created BIGSERIAL
  );
  CREATE TABLE IF NOT EXISTS hotel_gallery (
    hotel_id TEXT NOT NULL REFERENCES added_hotels(id) ON DELETE CASCADE,
    position SMALLINT NOT NULL CHECK (position BETWEEN 1 AND 3),
    photo BYTEA NOT NULL, PRIMARY KEY(hotel_id,position)
  );
  CREATE TABLE IF NOT EXISTS documents (
    kind TEXT NOT NULL, id TEXT NOT NULL, payload JSONB NOT NULL,
    created BIGSERIAL, PRIMARY KEY(kind,id)
  );
`

const url = new URL(process.env.DATABASE_URL)
if (process.env.RENDER || url.hostname.endsWith('.neon.tech')) {
  url.searchParams.set('sslmode', 'verify-full')
}
const connectionString = url.href
const pool = new Pool({ connectionString, max: 5, connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 10000, statement_timeout: 15000, allowExitOnIdle: true })
pool.on('error', () => console.error('Aura PostgreSQL connection interrupted'))
const context = new AsyncLocalStorage()
let setup
function ready() {
  return setup ??= pool.query(schema).catch(error => { setup = undefined; throw error })
}
// The application's statements use positional parameters and fixed column names.
function prepare(sql) {
  let index = 0
  const statement = sql.replace(/\?/g, () => '$' + ++index)
  async function query(values) {
    await ready()
    return (context.getStore() ?? pool).query(statement, values)
  }
  return {
    all: async (...values) => (await query(values)).rows,
    get: async (...values) => (await query(values)).rows[0],
    run: async (...values) => ({ changes: (await query(values)).rowCount }),
  }
}
async function atomic(callback) {
  await ready()
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await context.run(client, callback)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
module.exports = { db: { prepare, close: () => pool.end() }, atomic, postgres: true }
