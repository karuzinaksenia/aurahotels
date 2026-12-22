const { mkdirSync, readFileSync, renameSync, writeFileSync } = require('node:fs')
const { resolve } = require('node:path')

function collection(name) {
  const directory = resolve(process.env.AURA_DATA_DIR || resolve(__dirname, '../../../.aura-data'))
  const path = resolve(directory, name + '.json')

  const key = entry => name === 'reviews' ? JSON.stringify([entry.hotelId, entry.id]) : entry.id

  function read(filter = {}) {
    const { db, postgres } = require('./database')
    if (postgres && filter.owner) return db.prepare("SELECT payload FROM documents WHERE kind=? AND payload->>'owner'=? ORDER BY created DESC LIMIT 1")
      .all(name, filter.owner).then(rows => rows.map(row => row.payload))
    if (postgres && filter.id) return db.prepare('SELECT payload FROM documents WHERE kind=? AND id=?')
      .all(name, filter.id).then(rows => rows.map(row => row.payload))
    if (postgres && filter.ratings) return db.prepare(`SELECT payload->>'hotelId' AS "hotelId", (payload->>'rating')::int AS rating FROM documents WHERE kind=?`)
      .all(name)
    if (postgres && filter.summary && filter.hotelId) return db.prepare(`SELECT payload->>'hotelId' AS "hotelId",
      payload->>'message' AS message, (payload->>'rating')::int AS rating FROM documents
      WHERE kind=? AND payload->>'hotelId'=? ORDER BY created DESC, id`).all(name, filter.hotelId)
    if (postgres && filter.hotelId) return db.prepare("SELECT payload FROM documents WHERE kind=? AND payload->>'hotelId'=? ORDER BY created DESC")
      .all(name, filter.hotelId).then(rows => rows.map(row => row.payload))
    if (postgres) return db.prepare('SELECT payload FROM documents WHERE kind=? ORDER BY created DESC')
      .all(name).then(rows => rows.map(row => row.payload))
    try {
      return JSON.parse(readFileSync(path, 'utf8'))
    } catch (error) {
      if (error.code === 'ENOENT') return []
      throw error
    }
  }

  function write(entries) {
    mkdirSync(directory, { recursive: true, mode: 0o700 })
    const temporary = path + '.tmp'
    writeFileSync(temporary, JSON.stringify(entries), { mode: 0o600 })
    renameSync(temporary, path)
  }

  async function save(entry) {
    const { db, postgres } = require('./database')
    const id = key(entry)
    if (postgres) {
      await db.prepare('INSERT INTO documents(kind,id,payload) VALUES(?,?,?) ON CONFLICT(kind,id) DO UPDATE SET payload=excluded.payload')
        .run(name, id, JSON.stringify(entry))
    } else {
      const entries = read()
      const index = entries.findIndex(item => key(item) === id)
      if (index < 0) entries.unshift(entry)
      else entries[index] = entry
      write(entries)
    }
    return entry
  }

  return { read, save }
}

module.exports = { collection }
