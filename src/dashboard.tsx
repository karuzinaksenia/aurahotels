import React, { useEffect, useState } from 'react'
import { Link, matchPath, NavLink, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { LuChevronDown, LuMoon, LuSun } from 'react-icons/lu'

import { useSessionQuery, useSetFavoriteMutation, useImportFavoritesMutation } from './__data__/api'
import { getAuraConfig, getAuraFeatures } from './__data__/brojs'
import { copy } from './aura-catalog'
import type { Language } from './aura-catalog'
import { CurrencyContext } from './aura-currency'
import { useCatalogue } from './aura-live-catalog'
import { currencies, readCurrency } from './aura-money'
import { AdminPage } from './pages/admin/AdminPage'
import type { CatalogPage } from './pages/catalog/CatalogPage'
import { FaqPage } from './pages/faq/FaqPage'
import type { HomePage } from './pages/home/HomePage'
import { tripIdeas } from './pages/home/TripIdeas'
import type { HotelPage } from './pages/hotel/HotelPage'
import { LoginPage } from './pages/login/LoginPage'
import { ProfilePage } from './pages/profile/ProfilePage'
import { SupportPage } from './pages/support/SupportPage'
import { FavoritesContext } from './shared/FavoriteHeart'
import { SupportMenu } from './shared/SupportMenu'
import { accountCopy } from './shared/accountCopy'
import { adminUrl, base, catalogUrl, faqUrl, hotelBase, hotelRoute, hotelUrl, loginUrl, profileUrl, registerUrl, supportUrl } from './shared/routes'
import { AuraStyles } from './shared/styles/AuraStyles'

const languageOptions = [
  { code: 'ru', name: 'Русский' },
  { code: 'en', name: 'English' },
]

function LegacyHotel() {
  const { id } = useParams()
  const { search, hash } = useLocation()
  return <Navigate to={{ pathname: hotelUrl(id ?? ''), search, hash }} replace />
}

export type Pages = { HomePage: typeof HomePage, CatalogPage: typeof CatalogPage, HotelPage: typeof HotelPage }

export function Dashboard({ pages }: { pages: Pages }) {
  const { HomePage, CatalogPage, HotelPage } = pages
  const { pathname, hash, search } = useLocation()
  const currentHotelId = matchPath(hotelRoute, pathname)?.params.id
  const { entries } = useCatalogue()
  const currentHotel = entries.find(hotel => hotel.id === currentHotelId)
  const { data: user, isLoading: sessionLoading, refetch } = useSessionQuery(undefined, { pollingInterval: 60000, refetchOnFocus: true })
  const favorites = user?.favorites ?? []
  const [setFavorite, favoriteState] = useSetFavoriteMutation()
  const [importFavorites] = useImportFavoritesMutation()
  const userId = user?.id
  useEffect(() => {
    if (!userId) return
    const key = 'aura-favorites:' + userId
    try {
      const raw = localStorage.getItem(key)
      if (!raw || localStorage.getItem(key + ':imported')) return
      const ids: unknown = JSON.parse(raw)
      if (Array.isArray(ids) && ids.length) {
        importFavorites({ owner: userId, ids }).unwrap().then(() => {
          localStorage.setItem(key + ':imported', '1')
        }).catch(() => { /* Preserve the original list for a retry on the next login. */ })
      }
    } catch { /* Invalid legacy data must not prevent login. */ }
  }, [userId, importFavorites])
  const [language, setLanguage] = useState<Language>(() => localStorage.getItem('aura-language') === 'en' ? 'en' : 'ru')
  const [currency, setCurrency] = useState(() => readCurrency(localStorage.getItem('aura-currency')))
  const [dark, setDark] = useState(() => localStorage.getItem('aura-theme') === 'dark')
  const labels = copy[language]
  const email = getAuraConfig('contactEmail')
  const aiFlag = getAuraFeatures().aiConcierge
  const aiEnabled = aiFlag?.on !== false && String(aiFlag?.value) !== 'false'
  const account = accountCopy[language]
  const adminLabel = language === 'ru' ? 'Вход администратора' : 'Administrator sign-in'
  const supportLabel = language === 'ru' ? 'Поддержка' : 'Support'
  const faqLabel = language === 'ru' ? 'Вопросы и ответы' : 'Questions and answers'
  const accessLabel = language === 'ru' ? 'Вход / Регистрация' : 'Sign in / Register'
  const accessParams = new URLSearchParams(search)
  const tripTitle = pathname === catalogUrl
    ? tripIdeas.find(idea => idea.id === accessParams.get('trip'))?.title[language]
    : undefined
  const registerMode = accessParams.get('mode') === 'register'
  const legacyRegistration = new URLSearchParams(accessParams)
  legacyRegistration.set('mode', 'register')
  const homeLabel = language === 'ru' ? 'Главная' : 'Home'
  function toggleFavorite(hotel: string) {
    if (!user || favoriteState.isLoading) return
    setFavorite({ hotel, saved: !favorites.includes(hotel) })
  }

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])

  useEffect(() => {
    localStorage.setItem('aura-language', language)
    document.documentElement.lang = language
  }, [language])

  useEffect(() => {
    const titles = {
      [base]: homeLabel, [catalogUrl]: labels.catalog, [profileUrl]: account.profile,
      [loginUrl]: accessLabel, [adminUrl]: adminLabel, [supportUrl]: supportLabel, [faqUrl]: faqLabel,
    }
    const pageTitle = currentHotel?.name ?? tripTitle ?? titles[pathname] ?? labels.hotel
    document.title = pageTitle + ' | Aura Hotels'
  }, [currentHotel, tripTitle, pathname, labels, account, homeLabel, accessLabel, adminLabel, supportLabel, faqLabel])

  useEffect(() => {
    localStorage.setItem('aura-theme', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    localStorage.setItem('aura-currency', currency)
  }, [currency])

  return (
    <div className="aura" data-theme={dark ? 'dark' : 'light'}>
      <AuraStyles />
      <a className="aura-skip-link" href="#aura-main-content">{language === 'ru' ? 'Перейти к содержимому' : 'Skip to content'}</a>
      <header className="aura-header">
        <Link to={base} className="aura-brand"><span aria-hidden="true">◈</span> AURA <small>HOTELS</small></Link>
        <nav aria-label={labels.navigation}>
          <NavLink to={base} end>{homeLabel}</NavLink>
          <NavLink to={catalogUrl} end>{labels.catalog}</NavLink>
          {user ? <NavLink to={profileUrl} end>{account.profile}</NavLink> : <NavLink to={loginUrl} end className="aura-access-link">{accessLabel}</NavLink>}
        </nav>
        <div className="aura-settings">
          <div className="aura-setting-select">
            <select aria-label={labels.language} value={language} onChange={event => setLanguage(event.target.value === 'en' ? 'en' : 'ru')}>
              {languageOptions.map(option => <option key={option.code} value={option.code} lang={option.code}>{option.name}</option>)}
            </select>
            <LuChevronDown aria-hidden="true" />
          </div>
          <div className="aura-setting-select">
            <select className="aura-currency-select" aria-label={language === 'ru' ? 'Валюта' : 'Currency'}
              value={currency} onChange={event => setCurrency(readCurrency(event.target.value))}>
              {currencies.map(code => <option key={code} value={code}>{code}</option>)}
            </select>
            <LuChevronDown aria-hidden="true" />
          </div>
          <button type="button" aria-label={labels.theme} aria-pressed={dark} onClick={() => setDark(value => !value)}>
            {dark ? <LuMoon aria-hidden="true" /> : <LuSun aria-hidden="true" />}
          </button>
          <SupportMenu language={language} chatUrl={supportUrl} faqUrl={faqUrl} />
        </div>
      </header>
      <CurrencyContext.Provider value={currency}>
        <FavoritesContext.Provider value={user ? { ids: favorites, toggle: toggleFavorite } : null}>
          <main className="aura-main" id="aura-main-content" tabIndex={-1}>
            {favoriteState.isError && <p role="alert" className="aura-booking-error">{account.error}</p>}
            <Routes>
              <Route path={base} element={<HomePage language={language} labels={labels} />} />
              <Route path={catalogUrl} element={<CatalogPage language={language} labels={labels} aiEnabled={aiEnabled} />} />
              <Route path={hotelRoute} element={<HotelPage language={language} labels={labels} user={user} />} />
              <Route path={profileUrl} element={sessionLoading ? <p className="aura-section" role="status">{account.loading}</p> : user ? (
                <ProfilePage language={language} base={base} user={user} favorites={favorites} onSessionChange={() => refetch().unwrap()} />
              ) : <Navigate to={loginUrl + '?' + new URLSearchParams({ next: profileUrl })} replace />} />
              <Route path={adminUrl} element={<AdminPage language={language} />} />
              <Route path={supportUrl} element={<SupportPage language={language} />} />
              <Route path={faqUrl} element={<FaqPage language={language} chatUrl={supportUrl} />} />
              <Route path={loginUrl} element={<LoginPage key={registerMode ? 'register' : 'login'} language={language} mode={registerMode ? 'register' : 'login'} base={base} onSessionChange={() => refetch().unwrap()} />} />
              <Route path={registerUrl} element={<Navigate to={{ pathname: loginUrl, search: legacyRegistration.toString() }} replace />} />
              <Route path={base + '/bookings'} element={<Navigate to={profileUrl} replace />} />
              {hotelBase !== base + '/hotel' && <Route path={base + '/hotel/:id'} element={<LegacyHotel />} />}
              {hotelBase !== catalogUrl && <Route path={catalogUrl + '/:id'} element={<LegacyHotel />} />}
              <Route path="*" element={<Navigate to={base} replace />} />
            </Routes>
          </main>
        </FavoritesContext.Provider>
      </CurrencyContext.Provider>
      <footer id="aura-about" className="aura-footer">
        <div className="aura-footer-inner">
          <div><h2>{labels.about}</h2><p>{labels.aboutText}</p></div>
          <div><h3>{labels.why}</h3><ul>{labels.benefits.map(benefit => <li key={benefit}>{benefit}</li>)}</ul></div>
          <div>
            <h3>{labels.contact}</h3>
            {email ? <a href={'mailto:' + email}>{email}</a> : <p>{labels.contactPending}</p>}
            <p><Link to={adminUrl}>{adminLabel}</Link></p>
            <p><Link to={supportUrl}>{supportLabel}</Link></p>
          </div>
        </div>
      </footer>
    </div>
  )
}
