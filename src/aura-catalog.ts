import baseHotels from './aura-hotels-base.json'
import europeHotels from './aura-hotels-eu.json'
import worldHotels from './aura-hotels-world.json'
import groups from './aura-amenity-groups.json'
import { sampleRooms } from './aura-sample-rooms.cjs'
import ritzParis from './assets/premium/ritz-paris.jpg'
import ritzLondon from './assets/premium/ritz-london.jpg'
import fullertonBay from './assets/premium/fullerton-bay.jpg'
import suite from './assets/premium/suite.jpg'

export type Language = 'ru' | 'en'
type Localized = Record<Language, string>

export const amenityNames = {
  breakfast: { ru: 'Завтрак', en: 'Breakfast' },
  wifi: { ru: 'Бесплатный Wi-Fi', en: 'Free Wi-Fi' },
  airportTransfer: { ru: 'Трансфер', en: 'Airport transfer' },
  parking: { ru: 'Парковка', en: 'Parking' },
  pool: { ru: 'Бассейн', en: 'Pool' },
  fitness: { ru: 'Фитнес', en: 'Fitness centre' },
  restaurant: { ru: 'Бар или ресторан', en: 'Bar or restaurant' },
  conference: { ru: 'Конференц-зал', en: 'Meeting rooms' },
  spa: { ru: 'Спа-услуги', en: 'Spa' },
  laundry: { ru: 'Прачечная или стиральная машина', en: 'Laundry or washing machine' },
  ski: { ru: 'Склон для катания рядом', en: 'Ski slopes nearby' },
  beach: { ru: 'Пляж рядом', en: 'Beach nearby' },
  jacuzzi: { ru: 'Джакузи', en: 'Hot tub' },
  evCharging: { ru: 'Зарядка электромобилей', en: 'EV charging' },
  airConditioning: { ru: 'Кондиционер', en: 'Air conditioning' },
  privateBathroom: { ru: 'Ванная комната в номере', en: 'Private bathroom' },
  kitchen: { ru: 'Кухня', en: 'Kitchen' },
  balcony: { ru: 'Балкон', en: 'Balcony' },
  family: { ru: 'Подходит для детей', en: 'Family friendly' },
  accessible: { ru: 'Доступная среда', en: 'Accessible facilities' },
  pets: { ru: 'Можно с животными', en: 'Pets allowed' },
  smoking: { ru: 'Есть номера для курящих', en: 'Smoking rooms available' },
  metro: { ru: 'Рядом с метро', en: 'Near a metro station' },
}

export const amenityGroups = groups as Record<keyof typeof groups, readonly Amenity[]>

export const propertyTypes = {
  hotel: { ru: 'Отели', en: 'Hotels' },
  boutique: { ru: 'Бутик-отели', en: 'Boutique hotels' },
  resort: { ru: 'Курортные отели', en: 'Resorts' },
  apartment: { ru: 'Апарт-отели', en: 'Serviced apartments' },
  villa: { ru: 'Виллы', en: 'Villas' },
}

export type Amenity = keyof typeof amenityNames
export type Room = { id: string, name: Localized, price: number, maxGuests: number, amenities: Amenity[] }
export type PropertyType = keyof typeof propertyTypes
export type Credit = { author: string, url: string, license: string, licenseUrl: string, archival?: boolean }
export type Hotel = {
  id: string
  name: string
  photo: string
  city: string
  cityRu: string
  cityEn: string
  country?: string
  price: number
  rating: number
  catalogueRating?: number
  reviewCount?: number
  maxGuests: number
  stars: number
  type: PropertyType
  distance: number
  amenities: Amenity[]
  rooms?: Room[]
  description: Localized
  credit?: Credit
  photoCaption?: Localized
  illustrative: boolean
}

type SourceHotel = Omit<Hotel, 'illustrative' | 'rating' | 'reviewCount'>

const premiumPhotos: Record<string, string> = {
  'ritz-paris.jpg': ritzParis,
  'ritz-london.jpg': ritzLondon,
  'fullerton-bay.jpg': fullertonBay,
}
const europePhotos = require.context('./assets/premium/expanded-eu', false, /\.(?:jpe?g|webp|png)$/i)
const worldPhotos = require.context('./assets/premium/expanded-world', false, /\.(?:jpe?g|webp|png)$/i)

function resolvePhoto(catalogue: typeof europePhotos, name: string) {
  const path = './' + name
  return catalogue.keys().includes(path) ? catalogue(path) as string : undefined
}

function withPhoto(entry: SourceHotel, photo: string | undefined): Hotel {
  return {
    ...entry, rooms: entry.rooms ?? sampleRooms(entry), rating: 0, reviewCount: 0,
    photo: photo || suite, illustrative: !photo, credit: photo ? entry.credit : undefined,
  }
}

export const hotels: Hotel[] = [
  ...(baseHotels as SourceHotel[]).map(entry => withPhoto(entry, premiumPhotos[entry.photo])),
  ...(europeHotels as SourceHotel[]).map(entry => withPhoto(entry, resolvePhoto(europePhotos, entry.photo))),
  ...(worldHotels as SourceHotel[]).map(entry => withPhoto(entry, resolvePhoto(worldPhotos, entry.photo))),
]
export const copy = {
  ru: {
    catalog: 'Каталог', hotel: 'Отель', bookings: 'Мои бронирования', contacts: 'О нас', theme: 'Тёмная тема',
    language: 'Язык', navigation: 'Основная навигация',
    headline: 'Остановитесь красиво', intro: 'Премиальные отели для поездок, которые хочется запомнить',
    destination: 'Куда едем', all: 'Все направления', arrival: 'Заезд', departure: 'Выезд', guests: 'Гости',
    search: 'Найти отель', collection: 'Подборка отелей', sample: 'Демо-каталог · цены и условия для примера',
    filters: 'Расширенные фильтры', price: 'Цена за ночь', min: 'От', max: 'До', rating: 'Оценка гостей',
    anyRating: 'Любая', noRating: 'Пока нет оценок', facilities: 'Удобства', reset: 'Сбросить', sort: 'Сортировка',
    recommended: 'Рекомендуем', cheapFirst: 'Сначала дешевле', expensiveFirst: 'Сначала дороже', bestRated: 'По оценке', closest: 'Ближе к центру',
    property: 'Тип размещения', stars: 'Звёзды отеля', distance: 'Расстояние от центра', km: 'км',
    atHotel: 'В отеле и рядом', inRoom: 'В номере', policy: 'Особенности размещения',
    above: 'и выше', illustrative: 'Иллюстрация · не фото отеля',
    results: 'Найдено отелей', noResults: 'По этим условиям отелей нет. Измените фильтры или направление.',
    invalidDates: 'Укажите обе даты. Выезд должен быть позже заезда.',
    invalidPrice: 'Минимальная цена должна быть меньше или равна максимальной.',
    perNight: 'за ночь', back: 'Вернуться в каталог', details: 'Номера и цены', notFound: 'Отель не найден',
    findStay: 'Номера и цены', selectRoom: 'Выбрать даты и забронировать',
    tour: 'Карусель отелей', previous: 'Предыдущий слайд', next: 'Следующий слайд', slide: 'Слайд',
    about: 'О проекте Aura Hotels', why: 'Почему Aura Hotels',
    benefits: ['Премиальные отели в одном каталоге', 'Итоговая цена видна до брони', 'Брони можно посмотреть и отменить'],
    aboutText: 'Aura Hotels — командный проект о том, как выбирать премиальные отели и бронировать их онлайн.',
    contact: 'Почта команды', contactPending: 'Контактная почта появится перед публикацией.',
  },
  en: {
    catalog: 'Hotels', hotel: 'Hotel', bookings: 'My bookings', contacts: 'About', theme: 'Dark theme',
    language: 'Language', navigation: 'Main navigation',
    headline: 'Make your stay memorable', intro: 'Exceptional hotels for the trips you want to remember',
    destination: 'Destination', all: 'All destinations', arrival: 'Check-in', departure: 'Check-out', guests: 'Guests',
    search: 'Find a hotel', collection: 'Featured hotels', sample: 'Demo catalogue · sample rates and conditions',
    filters: 'Advanced filters', price: 'Price per night', min: 'From', max: 'To', rating: 'Guest rating',
    anyRating: 'Any', noRating: 'No ratings yet', facilities: 'Amenities', reset: 'Reset', sort: 'Sort by',
    recommended: 'Recommended', cheapFirst: 'Lowest price', expensiveFirst: 'Highest price', bestRated: 'Guest rating', closest: 'Distance from centre',
    property: 'Property type', stars: 'Hotel class', distance: 'Distance from the centre', km: 'km',
    atHotel: 'At the hotel and nearby', inRoom: 'In the room', policy: 'Guest policies',
    above: 'and above', illustrative: 'Illustrative photo',
    results: 'Hotels found', noResults: 'No hotels match. Try adjusting your filters or destination.',
    invalidDates: 'Enter both dates. Check-out must be after check-in.',
    invalidPrice: 'The minimum rate must be at or below the maximum.',
    perNight: 'per night', back: 'Back to hotels', details: 'Rooms and rates', notFound: 'Hotel not found',
    findStay: 'Rooms and rates', selectRoom: 'Choose dates and book',
    tour: 'Hotel carousel', previous: 'Previous slide', next: 'Next slide', slide: 'Slide',
    about: 'About Aura Hotels', why: 'Why Aura Hotels',
    benefits: ['Find premium hotels in one place', 'See the total before you book', 'View and cancel your bookings'],
    aboutText: 'Aura Hotels is a team project about finding premium hotels and booking a stay online.',
    contact: 'Team email', contactPending: 'Contact details will be added before launch.',
  },
}

export type Text = typeof copy[Language]

export function localDate() {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${today.getFullYear()}-${month}-${day}`
}
