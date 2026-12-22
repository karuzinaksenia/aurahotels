const { existsSync } = require('node:fs')
const { join } = require('node:path')
const { canonicalCity } = require('./cities')
const { readHotels } = require('./hotels-store')
const { sampleRooms } = require('../../../src/features/catalog/data/aura-sample-rooms.cjs')

const catalogueDir = join(__dirname, '../../../src/features/catalog/data')
const baseHotels = require('../../../src/features/catalog/data/aura-hotels-base.json')

function additionalHotels(filename) {
  const file = join(catalogueDir, filename)
  return existsSync(file) ? require(file) : []
}

const builtInHotels = [
  ...baseHotels,
  ...additionalHotels('aura-hotels-eu.json'),
  ...additionalHotels('aura-hotels-world.json'),
  ...additionalHotels('aura-hotels-international.json'),
].map(hotel => ({ ...hotel, rooms: hotel.rooms ?? sampleRooms(hotel) }))

async function settings() {
  const rows = await require('../db/database').db.prepare('SELECT id,settings FROM hotel_settings').all()
  return new Map(rows.map(row => [row.id, JSON.parse(row.settings)]))
}

function applySettings(hotel, patch) {
  // Old edits only contain prices and stock. New edits own the full list of room categories.
  const source = patch?.fullRooms ? patch.rooms : (hotel.rooms ?? sampleRooms(hotel))
  const rooms = source.map(room => ({
    stock: ({ standard: 20, deluxe: 10, suite: 5 })[room.id] ?? 5, closed: false,
    ...room, ...patch?.rooms.find(item => item.id === room.id),
  }))
  const open = rooms.filter(r => !r.closed)
  return { ...canonicalCity({ ...hotel, ...patch }), revision: patch?.revision ?? 0, rooms,
    maxGuests: Math.max(...(open.length ? open : rooms).map(r => r.maxGuests)),
    price: Math.min(...(open.length ? open : rooms).map(r => r.price)) }
}

async function readAddedHotels() {
  const edits = await settings()
  return (await readHotels()).filter(hotel => !edits.get(hotel.id)?.deleted).map(hotel => applySettings(hotel, edits.get(hotel.id)))
}

async function readCatalogue() {
  const edits = await settings()
  return [...builtInHotels, ...await readHotels()].filter(hotel => !edits.get(hotel.id)?.deleted).map(hotel => applySettings(hotel, edits.get(hotel.id)))
}

module.exports = { readAddedHotels, readCatalogue, builtInHotels, applySettings }
