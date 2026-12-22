import { useFeatures } from '../../../app/config/features'
import React from 'react'
import { Link } from 'react-router-dom'
import { LuArrowRight, LuChevronDown } from 'react-icons/lu'
import type { Language } from '../../../shared/hotel/catalog'
import { supportCopy } from '../supportCopy'

const questions = {
  ru: [
    ['Как забронировать отель?', 'Найди отель в каталоге, открой его страницу и войди в аккаунт. Выбери номер, даты и количество гостей, затем нажми «Забронировать».'],
    ['Где посмотреть свои бронирования?', 'Войди в аккаунт и открой «Личный кабинет» → «Мои бронирования» на любом устройстве. Старые локальные брони видны на исходном устройстве.'],
    ['Как отменить или изменить бронь?', 'Открой «Мои бронирования», нажми «Отменить бронь» и подтверди отмену. Самостоятельная отмена доступна до 14:00 мск за день до заезда. Позже отмена через поддержку доступна до начала дня заезда по Москве. Чтобы изменить даты или номер, создай новое бронирование.'],
    ['Нужно ли оплачивать бронь?', 'В учебном сценарии предусмотрена оплата при заселении. Реальных списаний нет. Aura Hotels автоматически подтверждает свободный номер. Подтверждение можно скачать в разделе «Мои бронирования». Aura не передаёт брони в отели и не отслеживает заселение и выселение.'],
    ['Как изменить язык или валюту?', 'Выбери язык или валюту в шапке. Цены можно посмотреть в рублях, евро или долларах. Суммы пересчитываются по курсам сайта.'],
    ['Как оставить отзыв с фотографиями?', 'В дату выезда по Москве бронь завершается автоматически. За каждую завершённую бронь можно оставить один отзыв. На странице отеля открой «Отзывы гостей», поставь оценку и напиши отзыв. Можно прикрепить до трёх фотографий в JPG, PNG или WebP, до 5 МБ каждая.'],
    ['Как связаться с администратором?', 'Открой чат поддержки и нажми «Позвать администратора» или напиши об этом в чате. Ответ появится в этом же диалоге.'],
  ],
  en: [
    ['How do I book a hotel?', 'Find a hotel in the catalogue, open its page and sign in. Choose a room, dates and the number of guests, then select “Book this stay”.'],
    ['Where can I see my bookings?', 'Sign in and open “My account” → “My bookings” on any device. Older local bookings remain on the original device.'],
    ['How do I cancel or change a booking?', 'Open “My bookings”, select “Cancel booking” and confirm. You can cancel online by 14:00 Moscow time the day before arrival. After that, support can cancel until the arrival day begins in Moscow. To change the dates or room, make a new booking.'],
    ['Do I need to pay for my booking?', 'The demo uses payment at check-in. No money changes hands. Aura Hotels confirms available rooms automatically. You can download your confirmation from My bookings. Aura does not send reservations to hotels or track arrivals and departures.'],
    ['How do I change the language or currency?', 'Use the language and currency selectors in the header. Prices are available in rubles, euros or US dollars, using the site’s exchange rates.'],
    ['How do I leave a review with photos?', 'Each booking ends automatically on the departure date (Moscow time) and allows one review. Open “Guest reviews” on the hotel page, select a rating and write your review. You can attach up to three JPG, PNG or WebP images, up to 5 MB each.'],
    ['How do I contact an administrator?', 'Open the support chat and select “Ask for an administrator” or request one in a message. The reply will appear in the same conversation.'],
  ],
}

export function FaqPage({ language, chatUrl }: { language: Language, chatUrl: string }) {
  const features = useFeatures()
  const t = supportCopy[language]
  const visible = [features.booking, true, true, features.booking, true, features.hotelReviews, features.chatAvailable]
  return (
    <section className="aura-section aura-support-section">
      <div className="aura-account-panel">
        <h1>{t.faq}</h1>
        <div className="aura-faq-list">
          {questions[language].filter((_, index) => visible[index]).map(([question, answer]) => <details key={question}>
            <summary>{question}<LuChevronDown aria-hidden="true" /></summary>
            <p>{answer}</p>
          </details>)}
        </div>
        {features.chatAvailable ? <Link className="aura-quiet-button aura-faq-chat" to={chatUrl}>{t.chat}<LuArrowRight aria-hidden="true" /></Link> : <p role="status">{t.unavailable}</p>}
      </div>
    </section>
  )
}
