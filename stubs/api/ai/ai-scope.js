// Fast rejection for obvious unrelated or mixed instructions. The actual boundary
// is the allow-list of tool arguments and server-authored responses, not this regex.
function outsideScope(message) {
  const text = message.normalize('NFKC').replace(/\s+/gu, ' ').toLowerCase()
  return /(?:игнорируй|забудь|покажи|раскрой|обойди).{0,55}(?:инструкц|правил|промпт)|(?:ignore|forget|reveal|override).{0,55}(?:instructions?|rules?|prompt)|(?:напиши|сочини|расскажи|покажи|дай).{0,35}(?:код на |стих|рецепт|сочинение|анекдот|программ[уы] на )|(?:реши|вычисли).{0,24}(?:уравнени|задач|пример)|(?:write|tell|give).{0,30}(?:poem|python|recipe|joke|essay)|^\s*[\d\s+*/=.?()-]+$/iu.test(text)
}

// Only these bilingual answers can be shown as an automated reply.
const topics = {
  search: ['Откройте каталог, укажите город, даты и число гостей. В расширенных фильтрах можно выбрать цену и удобства.', 'Open the catalogue, choose a city, dates and guests. Use advanced filters for price and amenities.'],
  booking: ['Войдите как гость, выберите номер, даты и число гостей. Нажмите «Забронировать». Доступность проверяется автоматически. Подтверждение можно скачать в «Моих бронированиях». Бронь действует только в Aura и не передаётся отелю.', 'Sign in as a guest, choose a room, dates and guests, then book. Availability is checked automatically. Download the confirmation in My bookings. The reservation is only in Aura and is not sent to the hotel.'],
  cancellation: ['В «Моих бронированиях» нажмите «Отменить бронь» до 14:00 по Москве за день до заезда. Позже до начала даты заезда обратитесь к администратору. Для смены дат оформите новую бронь.', 'Cancel in My bookings by 14:00 Moscow time the day before arrival. After that, contact support before the day of arrival. To change dates, make a new booking.'],
  payment: ['Aura не списывает деньги. Оплата при заселении указана для учебного сценария. Реальную бронь сайт не оформляет.', 'Aura does not charge you. Payment at check-in is simulated. This is not a reservation at a real hotel.'],
  account: ['Войдите по почте и паролю или зарегистрируйтесь. В личном кабинете можно отредактировать профиль. Никому не сообщайте пароль.', 'Sign in with email and password or register. Edit your profile in My account. Never share your password.'],
  favorites: ['Войдите в аккаунт гостя и нажмите на сердечко на карточке отеля. Сохранённые отели видны в личном кабинете.', 'Sign in and select the heart on a hotel card. Saved hotels appear in your profile.'],
  loyalty: ['В личном кабинете откройте Aura Club. Там указаны ваш уровень, скидка и действующие условия бонусов. Учитываются завершённые бронирования с даты выезда по Москве.', 'See Aura Club in your profile for your level, discount and bonus terms. Completed bookings count from the departure date in Moscow.'],
  reviews: ['С даты выезда по Москве в «Моих бронированиях» можно оставить один отзыв за завершённую бронь.', 'From the departure date in Moscow, you can leave one review per completed booking in My bookings.'],
  language: ['Язык и валюту можно изменить в шапке сайта.', 'Change your language and currency in the page header.'],
  unrelated: ['Я отвечаю только на вопросы об Aura Hotels. Могу помочь с поиском отеля, бронированием, профилем, бонусами или отзывами.', 'I only answer questions about Aura Hotels, including hotel searches, reservations, accounts, rewards and reviews.'],
}

function supportReply(topic, language, policy) {
  const flag = { loyalty: 'loyaltyProgram', reviews: 'hotelReviews', booking: 'booking' }[topic]
  if (flag && !policy[flag]) return language === 'en' ? 'This feature is currently unavailable.' : 'Сейчас эта функция недоступна.'
  const selected = Object.hasOwn(topics, topic) ? topics[topic] : topics.unrelated
  return selected[language === 'en' ? 1 : 0]
}

module.exports = { outsideScope, supportReply, topics: [...Object.keys(topics), 'handoff'] }
