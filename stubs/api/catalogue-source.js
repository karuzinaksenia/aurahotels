const { existsSync } = require('node:fs')
const { join } = require('node:path')
const { readHotels } = require('./hotels-store')
const { sampleRooms } = require('../../src/aura-sample-rooms.cjs')

const catalogueDir = join(__dirname, '..', '..', 'src')
const baseHotels = require('../../src/aura-hotels-base.json')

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

async function readCatalogue() {
  return [...builtInHotels, ...await readHotels()]
}

module.exports = { readCatalogue }
