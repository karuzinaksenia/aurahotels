import { CityField } from './hotels/CityField'
import { ChoiceField } from '../../shared/fields/ChoiceField'
import { Management } from './hotels/Management'
import { supportCopy } from '../support/supportCopy'
import { useFeatures } from '../../app/config/features'
import React, { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { sessions } from '../../app/api/baseApi'
import { useAddHotelMutation, useAdminLoginMutation, useAdminLogoutMutation, useAdminSessionQuery } from './api'
import { amenityGroups, amenityNames, propertyTypes } from '../../shared/hotel/catalog'
import type { Amenity, Hotel, Language, PropertyType } from '../../shared/hotel/catalog'
import { HotelPhotos } from './hotels/HotelPhotos'
import { currencies, readCurrency, toRub, fromRub } from '../../shared/currency/money'
import { useCurrency } from '../../shared/currency/currency'
import { hotelUrl } from '../../shared/routes'
import { AdminReviews, AdminSupport } from './AdminInbox'

function AmenityChoices({ language, name, options, title }: {
  language: Language, name: string, options: readonly Amenity[], title: string,
}) {
  return (
    <fieldset className="aura-admin-choices">
      <legend>{title}</legend>
      {options.map(amenity => (
        <label key={amenity}><input type="checkbox" name={name} value={amenity} />{amenityNames[amenity][language]}</label>
      ))}
    </fieldset>
  )
}

function errorCode(error: unknown) {
  if (typeof error !== 'object' || error === null || !('data' in error)) return undefined
  const data = error.data
  return typeof data === 'object' && data !== null && 'error' in data ? data.error : undefined
}

export function AdminPage({ language }: { language: Language }) {
  const ru = language === 'ru'
  const features = useFeatures()
  const [section, setSection] = useState<'hotel' | 'support' | 'reviews' | 'reservations' | 'inventory' | 'analytics'>('reservations')
  const sections = { reservations: ru ? 'Бронирования' : 'Bookings', inventory: ru ? 'Номерной фонд' : 'Inventory',
    analytics: ru ? 'Аналитика' : 'Analytics', hotel: ru ? 'Добавить отель' : 'Add a hotel', support: ru ? 'Обращения' : 'Support requests', reviews: ru ? 'Отзывы' : 'Reviews' }
  const { data: session, isLoading, isError, refetch } = useAdminSessionQuery(undefined, { refetchOnMountOrArgChange: true })
  const [checking, setChecking] = useState(false)
  const [invited, setInvited] = useState(false)
  const [login, loginState] = useAdminLoginMutation()
  const [logout, logoutState] = useAdminLogoutMutation()
  const [add, addState] = useAddHotelMutation()
  const [message, setMessage] = useState('')
  const [created, setCreated] = useState<Hotel>()
  const [photos, setPhotos] = useState<string[]>([])
  const [preparingPhoto, setPreparingPhoto] = useState(false)
  const [rooms, setRooms] = useState([1])
  const nextRoom = useRef(2)
  const siteCurrency = useCurrency()
  const [rateCurrency, setRateCurrency] = useState(siteCurrency)
  const saving = preparingPhoto || addState.isLoading
  const photoError = ru ? 'Не удалось подготовить фото. Выберите JPG, PNG или WebP до 5 МБ.' : 'Could not prepare the photo. Choose a JPG, PNG or WebP up to 5 MB.'
  const fallback = ru ? 'Не удалось выполнить действие. Попробуйте ещё раз.' : 'The request failed. Please try again.'

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (checking) return
    setChecking(true)
    const values = new FormData(event.currentTarget)
    setMessage('')
    try {
      await login({ email: String(values.get('email')), password: String(values.get('password')),
        code: invited ? String(values.get('code')).trim() : undefined }).unwrap()
      const current = await refetch().unwrap()
      if (!current.signedIn) {
        setMessage(ru ? 'Сервер принял данные, но не подтвердил вход. Обновите страницу и войдите без кода приглашения.'
          : 'Your credentials were accepted, but the session was not confirmed. Refresh and sign in without an invitation.')
      }
      setInvited(false)
    } catch (error) {
      switch (errorCode(error)) {
        case 'invalid_invite':
          setMessage(ru ? 'Проверьте почту и приглашение. Код действует 24 часа и только один раз.' : 'Check your email and invitation. Codes are valid once for 24 hours.')
          break
        case 'admin_not_configured':
          setMessage(ru ? 'Аккаунт администратора ещё не настроен на сервере.' : 'The administrator account has not been configured.')
          break
        case 'wrong_credentials':
          setMessage(ru ? 'Проверьте почту и пароль администратора.' : 'Check the administrator email and password.')
          break
        case 'too_many_attempts':
          setMessage(ru ? 'Слишком много попыток. Попробуйте через 15 минут.' : 'Too many attempts. Try again in 15 minutes.')
          break
        default:
          setMessage(fallback)
      }
    } finally {
      setChecking(false)
    }
  }

  async function signOut() {
    setMessage('')
    try {
      await logout().unwrap()
      setCreated(undefined)
      setPhotos([])
      setRooms([1])
      setSection('reservations')
    } catch {
      setMessage(fallback)
    }
  }

  async function saveHotel(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const field = (name: string) => String(values.get(name) ?? '').trim()
    const amenities = (name: string) => values.getAll(name) as Amenity[]
    setMessage('')
    setCreated(undefined)
    if (saving) return
    const link = field('photo')
    const [photo, ...gallery] = link ? [...photos, link] : photos
    if (!photo) {
      setMessage(ru ? 'Добавьте хотя бы одно фото.' : 'Add at least one photo.')
      return
    }
    try {
      const hotel = await add({
        name: field('name'), city: field('city'),
        photo, gallery, amenities: amenities('amenities'),
        rooms: rooms.map(id => ({
          name: { ru: field(`room-ru-${id}`), en: field(`room-en-${id}`) },
          price: Math.round(toRub(Number(field(`room-price-${id}`)), rateCurrency)),
          stock: Number(field(`room-stock-${id}`)),
          maxGuests: Number(field(`room-guests-${id}`)),
          amenities: amenities(`room-amenities-${id}`),
        })),
        stars: Number(field('stars')), distance: Number(field('distance')), type: field('type') as PropertyType,
        description: { ru: field('descriptionRu'), en: field('descriptionEn') },
      }).unwrap()
      setCreated(hotel)
      form.reset()
      setPhotos([])
      setRooms([1])
    } catch (error) {
      switch (errorCode(error)) {
        case 'invalid_photo':
          setMessage(photoError)
          break
        case 'invalid_city':
          setMessage(ru ? 'Выберите город из списка и повторите попытку.' : 'Select a listed city and try again.')
          break
        case 'invalid_hotel':
          setMessage(ru ? 'Проверьте поля формы. Если загружаете фото по ссылке, она должна начинаться с https://.' : 'Check the form fields. A photo link must start with https://.')
          break
        default:
          setMessage(fallback)
      }
    }
  }

  return (
    <section className={`aura-section ${session?.signedIn ? 'aura-admin-section' : 'aura-account-section'}`}>
      <div className="aura-account-panel">
        <div className="aura-admin-heading">
          <h1>{session?.signedIn ? sections[section] : invited ? (ru ? 'Регистрация администратора' : 'Admin registration') : (ru ? 'Вход администратора' : 'Administrator sign-in')}</h1>
          {session?.signedIn && <button type="button" className="aura-quiet-button" onClick={signOut} disabled={logoutState.isLoading || saving}>
            {ru ? 'Выйти из админки' : 'Sign out of admin'}
          </button>}
        </div>
        {isLoading ? <p role="status">{ru ? 'Проверяем вход…' : 'Checking sign-in…'}</p> : isError ? <p role="alert">{fallback}</p> : session?.signedIn ? (
          <>
            {sessions.memoryOnly('admin') && <p className="aura-muted">{ru
              ? 'Хранилище браузера недоступно. После обновления страницы потребуется снова войти.'
              : 'Browser storage is unavailable. Sign in again after reloading the page.'}</p>}
            <nav className="aura-profile-tabs" aria-label={ru ? 'Разделы админки' : 'Administration sections'}>
              {(['reservations', 'inventory', 'analytics', 'hotel', 'support', 'reviews'] as const)
                .filter(item => item === 'support' ? features.supportChat : item === 'reviews' ? features.hotelReviews : true).map(item => (
                  <button key={item} type="button" className="aura-quiet-button" aria-pressed={section === item} disabled={saving}
                    onClick={() => { setSection(item); setMessage('') }}>{sections[item]}</button>
                ))}
            </nav>
            {(section === 'inventory' || section === 'reservations' || section === 'analytics') &&
              <Management section={section} language={language} />}
            {section === 'support' && (features.supportChat ? <AdminSupport language={language} />
              : <p role="status">{supportCopy[language].unavailable}</p>)}
            {features.hotelReviews && section === 'reviews' && <AdminReviews language={language} />}
            <form className="aura-account-form" hidden={section !== 'hotel'} onSubmit={saveHotel} onInput={event => {
              const input = event.target
              if (input instanceof HTMLTextAreaElement || (input instanceof HTMLInputElement && input.type === 'text')) {
                input.setCustomValidity(input.value && !input.value.trim()
                  ? (ru ? 'Поле не может состоять только из пробелов.' : 'This field cannot contain only spaces.') : '')
              }
            }}>
              <p className="aura-form-note">{ru ? '* Обязательные поля. Остальные можно пропустить.' : '* Required fields. Other fields are optional.'}</p>
              <fieldset className="aura-admin-group">
                <legend>{ru ? 'Об отеле' : 'Hotel details'}</legend>
                <div className="aura-admin-fields">
                  <label>{ru ? 'Название отеля' : 'Hotel name'} *<input name="name" required maxLength={120} /></label>
                  <CityField language={language} />
                  <ChoiceField label={ru ? 'Звёзды' : 'Stars'} name="stars" required defaultValue="5"
                    options={[5,4,3].map(n => ({ value: String(n), label: n + ' ★' }))} />
                  <ChoiceField label={ru ? 'Тип размещения' : 'Property type'} name="type" required
                    options={Object.entries(propertyTypes).map(([value, name]) => ({ value, label: name[language] }))} />
                  <label>{ru ? 'Расстояние от центра, км' : 'Distance from centre, km'} *<input name="distance" type="number" min={0} max={500} step="any" placeholder={ru ? 'От 0 до 500' : '0 to 500'} required /></label>
                  <HotelPhotos language={language} photos={photos} change={setPhotos} disabled={saving}
                    setBusy={setPreparingPhoto} error={setMessage} />
                  <label>{ru ? 'Описание по-русски' : 'Description in Russian'} *<textarea name="descriptionRu" required maxLength={1000} rows={3} /></label>
                  <label>{ru ? 'Описание по-английски' : 'Description in English'} *<textarea name="descriptionEn" required maxLength={1000} rows={3} /></label>
                </div>
              </fieldset>
              <fieldset className="aura-admin-group">
                <legend>{ru ? 'Удобства и условия отеля' : 'Hotel amenities and policies'} · {ru ? 'необязательно' : 'optional'}</legend>
                <AmenityChoices language={language} name="amenities" options={[...amenityGroups.hotel, ...amenityGroups.location]} title={ru ? 'В отеле и рядом' : 'At the hotel and nearby'} />
                <AmenityChoices language={language} name="amenities" options={amenityGroups.policy} title={ru ? 'Условия размещения' : 'Guest policies'} />
              </fieldset>
              <fieldset className="aura-admin-group">
                <legend>{ru ? 'Категории номеров' : 'Room categories'} *</legend>
                <small>{ru ? 'Добавьте от 1 до 12 категорий.' : 'Add 1 to 12 room categories.'}</small>
                <div className="aura-admin-fields">
                  <ChoiceField label={ru ? 'Валюта цен номеров' : 'Room rate currency'} value={rateCurrency} required
                    onChange={code => setRateCurrency(readCurrency(code))} options={currencies.map(value => ({ value, label: value }))} />
                </div>
                {rateCurrency !== 'RUB' && <p>{ru ? 'Цены пересчитываются по условному курсу сайта.' : 'Prices are converted at the site’s exchange rates.'}</p>}
                {rooms.map((id, index) => (
                  <fieldset key={id} className="aura-admin-room">
                    <legend>{ru ? 'Категория' : 'Category'} {index + 1}</legend>
                    <div className="aura-admin-fields">
                      <label>{ru ? 'Название номера по-русски' : 'Room name in Russian'} *<input name={`room-ru-${id}`} required maxLength={80} /></label>
                      <label>{ru ? 'Название номера по-английски' : 'Room name in English'} *<input name={`room-en-${id}`} required maxLength={80} /></label>
                      <label>{ru ? 'Цена за ночь' : 'Price per night'}, {rateCurrency} *
                        <input name={`room-price-${id}`} type="number" min={rateCurrency === 'RUB' ? 1 : 0.01} max={fromRub(10000000, rateCurrency)} step={rateCurrency === 'RUB' ? 1 : 0.01} required />
                      </label>
                      <label>{ru ? 'Количество номеров' : 'Units'} *<input name={`room-stock-${id}`} type="number" min={1} max={10000} required defaultValue={5} /></label>
                      <ChoiceField label={ru ? 'Гостей в номере' : 'Guests per room'} name={`room-guests-${id}`} required defaultValue="2"
                        options={[1,2,3,4,5,6].map(n => ({ value: String(n), label: String(n) }))} />
                    </div>
                    <AmenityChoices language={language} name={`room-amenities-${id}`} options={amenityGroups.room} title={ru ? 'Удобства в номере · необязательно' : 'Room amenities · optional'} />
                    {rooms.length > 1 && <button className="aura-quiet-button" type="button" disabled={saving} onClick={() => setRooms(rooms.filter(roomId => roomId !== id))}>{ru ? 'Убрать категорию' : 'Remove category'}</button>}
                  </fieldset>
                ))}
                <button className="aura-quiet-button" type="button" disabled={saving || rooms.length === 12} onClick={() => {
                  const id = nextRoom.current++
                  setRooms(current => [...current, id])
                }}>{ru ? 'Добавить категорию номера' : 'Add a room category'}</button>
              </fieldset>
              <button type="submit" className="aura-button" disabled={saving}>
                {saving ? (ru ? 'Сохраняем отель…' : 'Saving hotel…') : (ru ? 'Добавить в каталог' : 'Add to catalogue')}
              </button>
            </form>
            {section === 'hotel' && created && <p role="status">{ru ? 'Отель добавлен.' : 'Hotel added.'} <Link to={hotelUrl(created.id)}>{created.name}</Link> · {created.cityRu} / {created.cityEn}</p>}
          </>
        ) : (
          <form className="aura-account-form" onSubmit={signIn}>
            <label>Email<input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
            <label>{ru ? 'Пароль администратора' : 'Administrator password'}
              <input name="password" type="password" autoComplete={invited ? 'new-password' : 'current-password'} minLength={12} maxLength={128} required />
            </label>
            {invited && <label>{ru ? 'Код приглашения' : 'Invitation code'}<input name="code" minLength={48} maxLength={48} required autoComplete="off" /></label>}
            <button type="submit" className="aura-button" disabled={checking || loginState.isLoading}>
              {invited ? (ru ? 'Создать аккаунт' : 'Create account') : (ru ? 'Войти в админку' : 'Sign in to admin')}
            </button>
            <button type="button" className="aura-quiet-button" disabled={checking} onClick={() => { setInvited(!invited); setMessage('') }}>
              {invited ? (ru ? 'Вернуться ко входу' : 'Back to sign in') : (ru ? 'Регистрация по приглашению' : 'Register with invitation')}
            </button>
          </form>
        )}
        {message && <p role="alert" className="aura-booking-error">{message}</p>}
      </div>
    </section>
  )
}
