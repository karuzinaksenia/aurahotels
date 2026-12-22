import type { Language } from '../../shared/hotel/catalog'
import { dateTimestamp } from './bookingData'

export const labels = {
  ru: {
    book: 'Забронировать', title: 'Выберите даты', checkIn: 'Заезд', checkOut: 'Выезд',
    guests: 'Гости', nightly: 'За ночь', total: 'Итого',
    arrivalError: 'Выберите сегодняшнюю или более позднюю дату заезда.',
    departureError: 'Дата выезда должна быть позже даты заезда.',
    guestsError: 'Укажите число гостей в пределах вместимости номера.',
    unavailable: 'Не удалось открыть список бронирований в этом браузере.',
    confirmed: 'Бронирование подтверждено', bookings: 'Мои бронирования',
    empty: 'Здесь появятся ваши бронирования.', catalog: 'Посмотреть отели',
    cancel: 'Отменить бронь', confirmCancel: 'Подтвердить отмену',
    keep: 'Сохранить бронь', cancelPrompt: 'Отменить это бронирование?',
    active: 'Активна', cancelled: 'Отменена',
    number: 'Номер брони', nights: 'Ночей', room: 'Категория номера', capacity: 'Вместимость',
  },
  en: {
    book: 'Book this stay', title: 'Choose your dates', checkIn: 'Check-in', checkOut: 'Check-out',
    guests: 'Guests', nightly: 'Per night', total: 'Total',
    arrivalError: 'Choose a check-in date that is today or later.',
    departureError: 'Choose a check-out date after check-in.',
    guestsError: 'Choose a guest count within the room capacity.',
    unavailable: 'Bookings could not be opened in this browser.',
    confirmed: 'Booking confirmed', bookings: 'My bookings',
    empty: 'Your bookings will appear here.', catalog: 'Browse hotels',
    cancel: 'Cancel booking', confirmCancel: 'Confirm cancellation',
    keep: 'Keep booking', cancelPrompt: 'Cancel this booking?',
    active: 'Active', cancelled: 'Cancelled',
    number: 'Booking reference', nights: 'Nights', room: 'Room category', capacity: 'Maximum guests',
  },
}

export function formatDate(value: string, language: Language) {
  return new Intl.DateTimeFormat(language === 'ru' ? 'ru-RU' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dateTimestamp(value))
}
