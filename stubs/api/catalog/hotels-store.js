const { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } = require('node:fs')
const { resolve } = require('node:path')

const directory = resolve(process.env.AURA_DATA_DIR || resolve(__dirname, '../../../.aura-data'))
const hotelFile = resolve(directory, 'hotels.json')
const photoDirectory = resolve(directory, 'hotel-photos')

function readHotels() {
  const { db, postgres } = require('../db/database')
  if (postgres) return db.prepare('SELECT details FROM added_hotels ORDER BY created').all().then(rows => rows.map(row => row.details))
  try {
    return JSON.parse(readFileSync(hotelFile, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
}

function photoName(id, index) {
  return id + (index ? '-' + index : '') + '.jpg'
}

function addHotel(hotel, images) {
  const { db, postgres, atomic } = require('../db/database')
  if (postgres) return atomic(async () => {
    await db.prepare('INSERT INTO added_hotels(id,details,photo) VALUES(?,?,?)')
      .run(hotel.id, JSON.stringify(hotel), images[0] ?? null)
    for (let index = 1; index < images.length; index++) {
      if (images[index]) await db.prepare('INSERT INTO hotel_gallery(hotel_id,position,photo) VALUES(?,?,?)')
        .run(hotel.id, index, images[index])
    }
    await require('./catalogue-index').saveHotel(require('./catalogue-source').applySettings(hotel))
    return hotel
  })
  const hotels = readHotels()
  mkdirSync(photoDirectory, { recursive: true, mode: 0o700 })
  const written = []
  const temporary = hotelFile + '.tmp'
  try {
    images.forEach((bytes, index) => {
      if (!bytes) return
      const path = resolve(photoDirectory, photoName(hotel.id, index))
      writeFileSync(path, bytes, { flag: 'wx', mode: 0o600 })
      written.push(path)
    })
    writeFileSync(temporary, JSON.stringify([...hotels, hotel]), { mode: 0o600 })
    renameSync(temporary, hotelFile)
  } catch (error) {
    for (const path of written) unlinkSync(path)
    throw error
  }
  return atomic(async () => {
    await require('./catalogue-index').saveHotel(require('./catalogue-source').applySettings(hotel))
    return hotel
  })
}

module.exports = { readHotels, addHotel, photoDirectory, photoName }
