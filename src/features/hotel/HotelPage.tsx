import { useFeatures } from '../../app/config/features'
import React from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import type { Account } from '../profile/api'
import { BookingForm } from '../booking/BookingForm'
import { amenityNames } from '../../shared/hotel/catalog'
import type { Language, Text } from '../../shared/hotel/catalog'
import { useCurrency } from '../../shared/currency/currency'
import { useHotelDetailsQuery } from '../catalog/api'
import { formatMoney } from '../../shared/currency/money'
import { FavoriteHeart } from '../favorites/FavoriteHeart'
import { accountCopy } from '../profile/accountCopy'
import { ratingText } from '../../shared/hotel/ratingText'
import { catalogUrl, loginUrl, profileUrl } from '../../shared/routes'
import { readStay } from '../../shared/search/readStay'
import { HotelGallery } from './HotelGallery'
import { HotelReviews } from '../reviews/HotelReviews'

export function HotelPage({ language, labels, user }: {
  language: Language
  labels: Text
  user: Account | null | undefined
}) {
  const features = useFeatures()
  const account = accountCopy[language]
  const currency = useCurrency()
  const location = useLocation()
  const { id } = useParams()
  const [params] = useSearchParams()
  const { currentData: item, isFetching: isLoading, error } = useHotelDetailsQuery(id || '', { skip: !id, refetchOnMountOrArgChange: true, pollingInterval: 30000 })

  function signInForRoom(roomId?: string) {
    const next = new URLSearchParams(params)
    if (roomId) next.set('room', roomId)
    const search = next.size ? '?' + next.toString() : ''
    return loginUrl + '?' + new URLSearchParams({ next: location.pathname + search + '#room-booking' })
  }

  return (
    <section className="aura-section aura-detail">
      <Link to={{ pathname: catalogUrl, search: params.toString() }} className="aura-back">{labels.back}</Link>
      {item ? (
        <>
          <div className="aura-detail-title">
            <div><p className="aura-muted">{language === 'ru' ? item.cityRu : item.cityEn}{item.stars > 0 && ` · ${item.stars} ★`} · {ratingText(item, language, labels)}</p><h1>{item.name}</h1></div>
            <div className="aura-detail-actions">
              <FavoriteHeart hotel={item} language={language} />
              {features.booking && <a href="#room-booking" className="aura-button">{labels.selectRoom}</a>}
            </div>
          </div>
          <HotelGallery key={item.id} hotel={item} language={language} />
          {item.illustrative && <p className="aura-muted">{labels.illustrative}</p>}
          <div className="aura-detail-body">
            <div>
              <p>{item.description[language]}</p>
              <h2>{labels.facilities}</h2>
              <ul className="aura-facilities">{item.amenities.map(amenity => <li key={amenity}>{amenityNames[amenity][language]}</li>)}</ul>
              {features.hotelReviews && <HotelReviews accountId={user?.id} key={item.id + user?.id} hotelId={item.id} language={language} />}
            </div>
            <div id="room-booking" className="aura-detail-booking">
              {item.rooms && <div className="aura-booking-panel aura-room-list">
                <h2>{labels.details}</h2>
                {item.demo && <p className="aura-muted">{language === 'ru' ? 'Номера, услуги и цены приведены для учебного бронирования.' : 'Rooms, amenities and prices are provided for demo bookings.'}</p>}
                <ul>
                  {item.rooms.map(room => (
                    <li key={room.id}>
                      <strong>{room.name[language]}</strong>
                      <span>{formatMoney(room.price, language, currency)} {labels.perNight}</span>
                      <span>{language === 'ru' ? `Вместимость: ${room.maxGuests}` : `Maximum guests: ${room.maxGuests}`}</span>
                      {room.amenities.length > 0 && <span>{room.amenities.map(amenity => amenityNames[amenity][language]).join(' · ')}</span>}
                      {room.closed && <span>{language === 'ru' ? 'Временно закрыто' : 'Temporarily closed'}</span>}
                      {features.booking && !user && !room.closed && <Link className="aura-room-choose" to={signInForRoom(room.id)}
                        aria-label={language === 'ru' ? `Выбрать номер «${room.name.ru}»` : `Choose ${room.name.en}`}>
                        {language === 'ru' ? 'Выбрать номер' : 'Choose room'}
                      </Link>}
                    </li>
                  ))}
                </ul>
              </div>}
              {!features.booking ? <p role="status">{language === 'ru' ? 'Новые бронирования временно недоступны.' : 'New bookings are temporarily unavailable.'}</p> : user ? <BookingForm key={item.id + user.id} hotel={item} language={language} initialValues={readStay(params)} initialRoom={params.get('room')} bookingsUrl={profileUrl} loyalty={user.loyalty} today={user.today} /> : (
                <div className="aura-booking-panel"><p>{account.loginToBook}</p><Link className="aura-button" to={signInForRoom()}>{account.login}</Link></div>
              )}
            </div>
          </div>
        </>
      ) : isLoading ? <p role="status">{account.loading}</p> : <h1>{error && !('status' in error && error.status === 404) ? account.error : labels.notFound}</h1>}
    </section>
  )
}
