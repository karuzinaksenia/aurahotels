const categories = [
  { id: 'standard', name: { ru: 'Стандарт', en: 'Standard' }, rate: 1, capacity: 2 },
  { id: 'deluxe', name: { ru: 'Делюкс', en: 'Deluxe' }, rate: 1.2, capacity: 3 },
  { id: 'suite', name: { ru: 'Люкс', en: 'Suite' }, rate: 1.45, capacity: Infinity },
]

function sampleRooms({ price, maxGuests }) {
  return categories.map(({ id, name, rate, capacity }) => ({
    id, name, price: Math.round(price * rate), maxGuests: Math.min(maxGuests, capacity), amenities: [],
  }))
}

module.exports = { sampleRooms }
