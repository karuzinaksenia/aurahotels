import React, { useEffect, useState } from 'react'
import { Link, matchPath, NavLink, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { LuChevronDown, LuMoon, LuSun } from 'react-icons/lu'
import { getConfigValue, getFeatures } from '@brojs/cli'

import { useSessionQuery } from './__data__/api'
import { copy } from './aura-catalog'
import type { Language } from './aura-catalog'
import { CurrencyContext } from './aura-currency'
import { useCatalogue } from './aura-live-catalog'
import { currencies, readCurrency } from './aura-money'
import { AdminPage } from './pages/admin/AdminPage'
import { CatalogPage } from './pages/catalog/CatalogPage'
import { FaqPage } from './pages/faq/FaqPage'
import { HomePage } from './pages/home/HomePage'
import { tripIdeas } from './pages/home/TripIdeas'
import { HotelPage } from './pages/hotel/HotelPage'
import { LoginPage } from './pages/login/LoginPage'
import { ProfilePage } from './pages/profile/ProfilePage'
import { SupportPage } from './pages/support/SupportPage'
import { FavoritesContext } from './shared/FavoriteHeart'
import { SupportMenu } from './shared/SupportMenu'
import { accountCopy } from './shared/accountCopy'
import { adminUrl, base, catalogUrl, faqUrl, hotelRoute, hotelUrl, loginUrl, profileUrl, registerUrl, supportUrl } from './shared/routes'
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

export function Dashboard() {
  const { pathname, hash, search } = useLocation()
  const currentHotelId = matchPath(hotelRoute, pathname)?.params.id
  const { entries } = useCatalogue()
  const currentHotel = entries.find(hotel => hotel.id === currentHotelId)
  const { data: user, isLoading: sessionLoading, refetch } = useSessionQuery()
  const [favorites, setFavorites] = useState<string[]>([])
  const userId = user?.id
  const [language, setLanguage] = useState<Language>(() => localStorage.getItem('aura-language') === 'en' ? 'en' : 'ru')
  const [currency, setCurrency] = useState(() => readCurrency(localStorage.getItem('aura-currency')))
  const [dark, setDark] = useState(() => localStorage.getItem('aura-theme') === 'dark')
  const labels = copy[language]
  const email = getConfigValue('aurahotels.contactEmail')
  const aiEnabled = getFeatures('aurahotels')?.aiConcierge?.value !== 'false'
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
  const favoriteKey = userId ? 'aura-favorites:' + userId : undefined

  useEffect(() => {
    try {
      const parsed: unknown = favoriteKey ? JSON.parse(localStorage.getItem(favoriteKey) || '[]') : []
      setFavorites(Array.isArray(parsed) ? parsed.filter(id => typeof id === 'string') : [])
    } catch {
      setFavorites([])
    }
  }, [favoriteKey])

  function toggleFavorite(id: string) {
    if (!favoriteKey) return
    const next = favorites.includes(id) ? favorites.filter(item => item !== id) : [...favorites, id]
    localStorage.setItem(favoriteKey, JSON.stringify(next))
    setFavorites(next)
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
        <FavoritesContext.Provider value={favoriteKey ? { ids: favorites, toggle: toggleFavorite } : null}>
          <main className="aura-main" id="aura-main-content" tabIndex={-1}>
            <Routes>
              <Route path={base} element={<HomePage language={language} labels={labels} />} />
              <Route path={catalogUrl} element={<CatalogPage language={language} labels={labels} aiEnabled={aiEnabled} />} />
              <Route path={hotelRoute} element={<HotelPage language={language} labels={labels} user={user} />} />
              <Route path={profileUrl} element={sessionLoading ? <p className="aura-section" role="status">{account.loading}</p> : user ? (
                <ProfilePage language={language} base={base} user={user} favorites={favorites} onSessionChange={refetch} />
              ) : <Navigate to={loginUrl + '?' + new URLSearchParams({ next: profileUrl })} replace />} />
              <Route path={adminUrl} element={<AdminPage language={language} base={base} />} />
              <Route path={supportUrl} element={<SupportPage language={language} />} />
              <Route path={faqUrl} element={<FaqPage language={language} chatUrl={supportUrl} />} />
              <Route path={loginUrl} element={<LoginPage key={registerMode ? 'register' : 'login'} language={language} mode={registerMode ? 'register' : 'login'} base={base} onSessionChange={refetch} />} />
              <Route path={registerUrl} element={<Navigate to={{ pathname: loginUrl, search: legacyRegistration.toString() }} replace />} />
              <Route path={base + '/bookings'} element={<Navigate to={profileUrl} replace />} />
              <Route path={base + '/hotel/:id'} element={<LegacyHotel />} />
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
