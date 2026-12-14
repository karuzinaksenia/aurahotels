const { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } = require('node:fs')
const { resolve } = require('node:path')

const directory = resolve(process.env.AURA_DATA_DIR || resolve(__dirname, '../../.aura-data'))
const hotelFile = resolve(directory, 'hotels.json')
const photoDirectory = resolve(directory, 'hotel-photos')

function readHotels() {
  const { db, postgres } = require('./database')
  if (postgres) return db.prepare('SELECT details FROM added_hotels ORDER BY created').all().then(rows => rows.map(row => row.details))
  try {
    return JSON.parse(readFileSync(hotelFile, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
}

function addHotel(hotel, photoBytes) {
  const { db, postgres } = require('./database')
  if (postgres) return db.prepare('INSERT INTO added_hotels(id,details,photo) VALUES(?,?,?)')
    .run(hotel.id, JSON.stringify(hotel), photoBytes ?? null).then(() => hotel)
  const hotels = readHotels()
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const photoFile = resolve(photoDirectory, hotel.id + '.jpg')
  if (photoBytes) {
    mkdirSync(photoDirectory, { recursive: true, mode: 0o700 })
    writeFileSync(photoFile, photoBytes, { flag: 'wx', mode: 0o600 })
  }
  const temporary = hotelFile + '.tmp'
  try {
    writeFileSync(temporary, JSON.stringify([...hotels, hotel]), { mode: 0o600 })
    renameSync(temporary, hotelFile)
  } catch (error) {
    if (photoBytes) unlinkSync(photoFile)
    throw error
  }
  return hotel
}

module.exports = { readHotels, addHotel, photoDirectory }
