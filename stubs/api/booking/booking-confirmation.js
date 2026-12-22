function message(b, language = b.language || 'ru') {
  const ru = language !== 'en'
  const ref = b.id.slice(0, 8).toUpperCase()
  const price = new Intl.NumberFormat(ru ? 'ru-RU' : 'en-GB', { style: 'currency', currency: 'RUB' }).format(b.total)
  return {
    subject: ru ? `Aura Hotels · Бронь №${ref} подтверждена в учебном каталоге` : `Aura Hotels · Demo booking #${ref} confirmed`,
    text: [
      ru ? 'Бронь действует только в Aura Hotels. Отель не получил заказ. Платить и приезжать по этой брони не нужно.'
        : 'This reservation is only in Aura Hotels. The hotel has not received it. No payment or travel is required.',
      '', (ru ? 'Номер брони — ' : 'Reference — ') + b.id, b.hotelName, b.roomName[language],
      (ru ? 'Заезд — ' : 'Check-in — ') + b.checkIn, (ru ? 'Выезд — ' : 'Check-out — ') + b.checkOut,
      (ru ? 'Гостей — ' : 'Guests — ') + b.guests,
      (ru ? 'Итого с учётом скидок и бонусов — ' : 'Total after discounts and points — ') + price,
      ru ? 'Способ оплаты в учебном сценарии — при заселении. Списаний на сайте нет.'
        : 'The demo uses payment at check-in. No online charge was made.',
      '', ru ? 'Актуальный статус доступен в личном кабинете в разделе «Мои бронирования».'
        : 'See My bookings in your account for the current status.',
    ].join('\n'),
  }
}

module.exports = { message }
