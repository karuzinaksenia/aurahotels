import { useFeatures } from '../../app/config/features'
import { hotelUrl } from '../../shared/routes'
import { MemberPanel } from './MemberPanel'
import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { sessions } from '../../app/api/baseApi'
import { useHotelCardsQuery } from '../catalog/api'
import { useLogoutMutation } from '../auth/api'
import { useUpdateProfileMutation } from './api'
import type { Account } from './api'
import { BookingList } from '../booking/BookingList'
import type { Language } from '../../shared/hotel/catalog'
import { accountCopy } from './accountCopy'
import type { SessionChange } from './accountCopy'

export function ProfilePage({ language, base, user, favorites, onSessionChange }: {
  language: Language
  base: string
  user: Account
  favorites: string[]
  onSessionChange: SessionChange
}) {
  const features = useFeatures()
  const text = accountCopy[language]
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [logout, { isLoading }] = useLogoutMutation()
  const [update] = useUpdateProfileMutation()
  const [error, setError] = useState(false)
  const showFavorites = params.get('tab') === 'favorites'
  const [page, setPage] = useState(0)
  const ids = favorites.slice(page * 12, page * 12 + 12)
  const { currentData: saved = [], isFetching, isError } = useHotelCardsQuery(ids, { skip: !showFavorites || !ids.length })
  const catalogue = base + '/hotels'

  async function signOut() {
    try {
      await logout().unwrap()
      await onSessionChange()
      navigate(base, { replace: true })
    } catch {
      setError(true)
    }
  }

  return (
    <section className="aura-section">
      <div className="aura-profile-heading">
        <h1>{text.profile}</h1>
        <button type="button" className="aura-quiet-button" onClick={signOut} disabled={isLoading}>{text.logout}</button>
      </div>
      {error && <p role="alert" className="aura-booking-error">{text.error}</p>}
      {sessions.memoryOnly('accounts') && <p className="aura-muted">{language === 'ru'
        ? 'Хранилище браузера недоступно. После обновления страницы потребуется снова войти.'
        : 'Browser storage is unavailable. Sign in again after reloading the page.'}</p>}
      <MemberPanel policy={features} key={'profile-' + user.id} language={language} user={user} save={data => update(data).unwrap()} />
      <div className="aura-profile-tabs">
        <button type="button" className="aura-quiet-button" aria-pressed={!showFavorites} onClick={() => setParams({})}>{text.bookings}</button>
        <button type="button" className="aura-quiet-button" aria-pressed={showFavorites} onClick={() => setParams({ tab: 'favorites' })}>{text.favorites}</button>
      </div>
      {showFavorites ? (
        isFetching ? <p>{text.loading}</p> : isError ? <p role="alert">{text.error}</p> : saved.length ? <><ul className="aura-favorite-list">{saved.map(hotel => (
          <li key={hotel.id}><Link to={hotelUrl(hotel.id)}><img src={hotel.photo} alt="" /><span>{hotel.name}</span></Link></li>
        ))}</ul>
        {page > 0 && <button className="aura-quiet-button" onClick={() => setPage(page - 1)}>{language === 'ru' ? 'Назад' : 'Previous'}</button>}
        {favorites.length > (page + 1) * 12 && <button className="aura-quiet-button" onClick={() => setPage(page + 1)}>{language === 'ru' ? 'Далее' : 'Next'}</button>}
        </> : <div className="aura-empty"><p>{text.empty}</p><Link className="aura-button" to={catalogue}>{text.catalog}</Link></div>
      ) : <BookingList key={'bookings-' + user.id} language={language} catalogUrl={catalogue} accountId={user.id} today={user.today} />}
    </section>
  )
}
