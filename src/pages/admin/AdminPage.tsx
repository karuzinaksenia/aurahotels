import { Management } from './Management'
import { features } from '../../__data__/brojs'
import React, { useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { sessions, useAddHotelMutation, useAdminLoginMutation, useAdminLogoutMutation, useAdminSessionQuery } from '../../__data__/api'
import { amenityGroups, amenityNames, propertyTypes } from '../../aura-catalog'
import type { Amenity, Hotel, Language, PropertyType } from '../../aura-catalog'
import { imageTypes, preparePhoto } from '../../aura-photo'
import { currencies, readCurrency, toRub, fromRub } from '../../aura-money'
import { useCurrency } from '../../aura-currency'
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
  const [photoFile, setPhotoFile] = useState<File>()
  const [preparingPhoto, setPreparingPhoto] = useState(false)
  const photoHelp = useId()
  const photoInput = useRef<HTMLInputElement>(null)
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
      setPhotoFile(undefined)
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
    let photo = field('photo')
    if (photoFile) {
      setPreparingPhoto(true)
      try {
        photo = await preparePhoto(photoFile, 1600, 0.84)
      } catch {
        setMessage(photoError)
        return
      } finally {
        setPreparingPhoto(false)
      }
    }
    try {
      const hotel = await add({
        name: field('name'), cityRu: field('cityRu'), cityEn: field('cityEn'), country: field('country'),
        photo, amenities: amenities('amenities'),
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
      setPhotoFile(undefined)
      setRooms([1])
    } catch (error) {
      switch (errorCode(error)) {
        case 'invalid_photo':
          setMessage(photoError)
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
            {section === 'support' && <AdminSupport language={language} />}
            {section === 'reviews' && <AdminReviews language={language} />}
            <form className="aura-account-form" hidden={section !== 'hotel'} onSubmit={saveHotel}>
              <fieldset className="aura-admin-group">
                <legend>{ru ? 'Об отеле' : 'Hotel details'}</legend>
                <div className="aura-admin-fields">
                  <label className="aura-admin-wide">{ru ? 'Название отеля' : 'Hotel name'}<input name="name" required maxLength={120} /></label>
                  <label>{ru ? 'Город по-русски' : 'City in Russian'}<input name="cityRu" required maxLength={80} /></label>
                  <label>{ru ? 'Город по-английски' : 'City in English'}<input name="cityEn" required maxLength={80} /></label>
                  <label>{ru ? 'Код страны (например, FR)' : 'Country code (e.g. FR)'}<input name="country" required pattern="[A-Za-z]{2}" maxLength={2} /></label>
                  <label>{ru ? 'Звёзды' : 'Stars'}
                    <select name="stars" defaultValue="5"><option value="5">5 ★</option><option value="4">4 ★</option><option value="3">3 ★</option></select>
                  </label>
                  <label>{ru ? 'Тип размещения' : 'Property type'}
                    <select name="type">{Object.entries(propertyTypes).map(([id, name]) => <option value={id} key={id}>{name[language]}</option>)}</select>
                  </label>
                  <label>{ru ? 'Расстояние от центра, км' : 'Distance from centre, km'}<input name="distance" type="number" min={0} max={500} step="any" required /></label>
                  <div className="aura-admin-photo-field">
                    <label>{ru ? 'Загрузить фото с устройства' : 'Upload a photo from your device'}
                      <input ref={photoInput} type="file" accept={imageTypes.join(',')} aria-describedby={photoHelp}
                        disabled={saving} onChange={event => { setPhotoFile(event.target.files?.[0]); setMessage('') }} />
                    </label>
                    <small id={photoHelp}>{ru ? 'JPG, PNG или WebP, до 5 МБ.' : 'JPG, PNG or WebP, up to 5 MB.'}</small>
                    {photoFile && <button className="aura-quiet-button" type="button" disabled={saving} onClick={() => {
                      if (photoInput.current) photoInput.current.value = ''
                      setPhotoFile(undefined)
                      setMessage('')
                      photoInput.current?.focus()
                    }}>{ru ? 'Убрать выбранное фото' : 'Remove selected photo'}</button>}
                  </div>
                  <label>{ru ? 'Или вставить HTTPS-ссылку на фото' : 'Or paste an HTTPS photo URL'}
                    <input name="photo" type="url" disabled={Boolean(photoFile)} required={!photoFile} maxLength={2048} />
                  </label>
                  <label>{ru ? 'Описание по-русски' : 'Description in Russian'}<textarea name="descriptionRu" required maxLength={1000} rows={3} /></label>
                  <label>{ru ? 'Описание по-английски' : 'Description in English'}<textarea name="descriptionEn" required maxLength={1000} rows={3} /></label>
                </div>
              </fieldset>
              <fieldset className="aura-admin-group">
                <legend>{ru ? 'Удобства и условия отеля' : 'Hotel amenities and policies'}</legend>
                <AmenityChoices language={language} name="amenities" options={[...amenityGroups.hotel, ...amenityGroups.location]} title={ru ? 'В отеле и рядом' : 'At the hotel and nearby'} />
                <AmenityChoices language={language} name="amenities" options={amenityGroups.policy} title={ru ? 'Условия размещения' : 'Guest policies'} />
              </fieldset>
              <fieldset className="aura-admin-group">
                <legend>{ru ? 'Категории номеров' : 'Room categories'}</legend>
                <div className="aura-admin-fields">
                  <label>{ru ? 'Валюта цен номеров' : 'Room rate currency'}
                    <select value={rateCurrency} onChange={event => setRateCurrency(readCurrency(event.target.value))}>
                      {currencies.map(currency => <option key={currency}>{currency}</option>)}
                    </select>
                  </label>
                </div>
                {rateCurrency !== 'RUB' && <p>{ru ? 'Цены пересчитываются по условному курсу сайта.' : 'Prices are converted at the site’s exchange rates.'}</p>}
                {rooms.map((id, index) => (
                  <fieldset key={id} className="aura-admin-room">
                    <legend>{ru ? 'Категория' : 'Category'} {index + 1}</legend>
                    <div className="aura-admin-fields">
                      <label>{ru ? 'Название номера по-русски' : 'Room name in Russian'}<input name={`room-ru-${id}`} required maxLength={80} /></label>
                      <label>{ru ? 'Название номера по-английски' : 'Room name in English'}<input name={`room-en-${id}`} required maxLength={80} /></label>
                      <label>{ru ? 'Цена за ночь' : 'Price per night'}, {rateCurrency}
                        <input name={`room-price-${id}`} type="number" min={rateCurrency === 'RUB' ? 1 : 0.01} max={fromRub(10000000, rateCurrency)} step={rateCurrency === 'RUB' ? 1 : 0.01} required />
                      </label>
                      <label>{ru ? 'Количество номеров' : 'Units'}<input name={`room-stock-${id}`} type="number" min={1} max={10000} required defaultValue={5} /></label>
                      <label>{ru ? 'Гостей в номере' : 'Guests per room'}<input name={`room-guests-${id}`} type="number" min={1} max={6} required defaultValue={2} /></label>
                    </div>
                    <AmenityChoices language={language} name={`room-amenities-${id}`} options={amenityGroups.room} title={ru ? 'Удобства в номере' : 'Room amenities'} />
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
