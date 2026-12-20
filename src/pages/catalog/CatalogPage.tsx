import { supportCopy } from '../../shared/supportCopy'
import { useSearchHotelsQuery, useSearchOptionsQuery } from '../../__data__/api'
import React, { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LuArrowUpRight, LuChevronDown, LuSlidersHorizontal, LuSparkles } from 'react-icons/lu'
import { propertyTypes } from '../../aura-catalog'
import type { Language, Text } from '../../aura-catalog'
import { useCurrency } from '../../aura-currency'
import { initialFilters } from '../../aura-filter'
import type { HotelResult, SearchQuery } from '../../aura-filter'
import { formatMoney } from '../../aura-money'
import { FavoriteHeart } from '../../shared/FavoriteHeart'
import { ratingText } from '../../shared/ratingText'
import { catalogUrl, hotelUrl } from '../../shared/routes'
import { StaySearch } from '../../shared/search/StaySearch'
import { readStay } from '../../shared/search/readStay'
import { findCollection } from '../home/TripIdeas'
import { AiAgent } from './AiAgent'
import { FilterPanel } from './FilterPanel'

function HotelGrid({ items, language, labels, search = '' }: {
  items: HotelResult[]
  language: Language
  labels: Text
  search?: string
}) {
  const currency = useCurrency()

  return (
    <div className="aura-grid">
      {items.map((item, index) => {
        const params = new URLSearchParams(search)
        if (item.matchingRoomId) params.set('room', item.matchingRoomId)
        const destination = { pathname: hotelUrl(item.id), search: params.toString() }
        return (
          <article key={item.id} className="aura-card">
            <Link to={destination} className="aura-card-photo" data-hotel={item.id} tabIndex={-1} aria-hidden="true">
              <img src={item.photo} alt="" referrerPolicy="no-referrer" loading={index < 6 ? 'eager' : 'lazy'} />
              {item.illustrative && <span>{labels.illustrative}</span>}
            </Link>
            <FavoriteHeart hotel={item} language={language} />
            <div className="aura-card-body">
              <div className="aura-card-meta">
                <span>{language === 'ru' ? item.cityRu : item.cityEn}{item.stars > 0 && ` · ${item.stars} ★`}</span>
                <span className={item.rating > 0 ? 'aura-rating' : 'aura-muted'}>{ratingText(item, language, labels)}</span>
              </div>
              <h3><Link to={destination}>{item.name}</Link></h3>
              <p className="aura-card-description">{item.description[language]}</p>
              <p className="aura-muted">{propertyTypes[item.type][language]}{item.distance != null && <> · {new Intl.NumberFormat(language).format(item.distance)} {labels.km}</>}{item.demo && (language === 'ru' ? ' · Демоцены' : ' · Sample rates')}</p>
              <div className="aura-card-bottom">
                <p><strong>{labels.min} {formatMoney(item.price, language, currency)}</strong><span className="aura-muted">{labels.perNight}</span></p>
                <Link aria-label={`${labels.details} · ${item.name}`} to={destination}>
                  {labels.details}<LuArrowUpRight aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export function CatalogPage({ language, labels, aiEnabled }: { language: Language, labels: Text, aiEnabled: boolean }) {
  const currency = useCurrency()
  const [params] = useSearchParams()
  const { guests, checkIn, checkOut } = readStay(params)
  const { data: options } = useSearchOptionsQuery()
  const [filters, setFilters] = useState(initialFilters)
  const [applied, setApplied] = useState(filters)
  useEffect(() => {
    const timeout = setTimeout(() => setApplied(filters), 250)
    return () => clearTimeout(timeout)
  }, [filters])
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [agentOpen, setAgentOpen] = useState(false)
  useEffect(() => {
    if (!aiEnabled) setAgentOpen(false)
  }, [aiEnabled])
  const agentButton = useRef<HTMLButtonElement>(null)
  const invalidPrice = filters.minPrice !== undefined && filters.maxPrice !== undefined && filters.minPrice > filters.maxPrice
  const trip = findCollection(params.get('trip'))
  const query: SearchQuery = {
    ...applied, guests, checkIn, checkOut, destination: params.get('destination') || '',
    ids: trip?.hotelIds, limit: 12,
  }

  function closeAgent() {
    setAgentOpen(false)
    agentButton.current?.focus()
  }

  return (
    <>
      <div className="aura-section aura-catalog-heading">
        {!trip && <h1>{labels.catalog}</h1>}
        {currency !== 'RUB' && <p className="aura-muted">{language === 'ru'
          ? 'Пересчёт по условному курсу' : 'Converted at site rates'}</p>}
      </div>
      <div className="aura-catalog-search"><StaySearch language={language} labels={labels} /></div>
      <div className="aura-search-tools">
        <div className="aura-search-tools-actions">
          <button type="button" className="aura-button aura-advanced-trigger" aria-expanded={filtersOpen}
            aria-controls="aura-filters" onClick={() => setFiltersOpen(open => !open)}>
            <LuSlidersHorizontal aria-hidden="true" />{labels.filters}<LuChevronDown aria-hidden="true" />
          </button>
          {aiEnabled ? (
            <button type="button" ref={agentButton} className="aura-button aura-ai-agent-trigger"
              aria-expanded={agentOpen} aria-controls={agentOpen ? 'aura-ai-agent' : undefined}
              onClick={() => setAgentOpen(open => !open)}>
              <LuSparkles aria-hidden="true" />{language === 'ru' ? 'ИИ-агент' : 'AI agent'}
            </button>
          ) : <span role="status" className="aura-muted">{supportCopy[language].unavailable}</span>}
        </div>
        <FilterPanel language={language} labels={labels} filters={filters} setFilters={setFilters} opened={filtersOpen} priceLimit={options?.priceLimit ?? 500000} distanceLimit={options?.distanceLimit ?? 30} />
        {aiEnabled && agentOpen && <AiAgent key={params.toString()} cities={options?.cities ?? []} language={language} hotelUrl={hotelUrl} search={params.toString()} close={closeAgent} />}
      </div>
      <section id="catalogue" className="aura-section" aria-labelledby="hotel-list-title">
        <div className="aura-section-heading">
          {trip ? <h1 id="hotel-list-title" className="aura-trip-results-title">{trip.title[language]}</h1>
            : <h2 id="hotel-list-title">{labels.collection}</h2>}
          {trip && <Link className="aura-quiet-button" to={catalogUrl}>{language === 'ru' ? 'Весь каталог' : 'All hotels'}</Link>}
        </div>
        {invalidPrice ? <p role="alert">{labels.invalidPrice}</p>
          : <SearchResults key={JSON.stringify(query)} query={query} pending={filters !== applied}
            language={language} labels={labels} search={params.toString()} />}
      </section>
    </>
  )
}

// The key above resets the cursor history whenever the search criteria change.
function SearchResults({ query, pending, language, labels, search }: {
  query: SearchQuery, pending: boolean, language: Language, labels: Text, search: string
}) {
  const ru = language === 'ru'
  const [history, setHistory] = useState<string[]>([])
  const cursor = history[history.length - 1]
  const { currentData, isError, isFetching, refetch } = useSearchHotelsQuery({ ...query, cursor }, {
    pollingInterval: query.checkIn ? 30000 : 60000, refetchOnMountOrArgChange: true,
  })
  const results = currentData?.items ?? []
  const next = currentData?.nextCursor
  function move(stack: string[]) {
    setHistory(stack)
    document.getElementById('catalogue')?.scrollIntoView({ block: 'start' })
  }
  return (
    <div className="aura-results" aria-busy={pending || isFetching}>
      {isError ? <div role="alert">
        <p>{ru ? 'Не удалось загрузить отели. Проверьте даты и условия поиска.' : 'Unable to load hotels. Check your dates and filters.'}</p>
        <button type="button" className="aura-quiet-button" onClick={() => refetch()}>{ru ? 'Повторить' : 'Retry'}</button>
      </div> : !currentData ? <p role="status">{ru ? 'Ищем отели…' : 'Searching…'}</p> : (
        <>
          <p className="aura-result-count" role="status">
            {ru ? 'Страница' : 'Page'} {history.length + 1} · {ru ? 'Отелей на странице' : 'Hotels on this page'} {results.length}
          </p>
          {!results.length && <p className="aura-no-results">{query.checkIn
            ? (ru ? 'Нет подходящих номеров. Попробуйте другие даты или измените фильтры.' : 'Try other dates or filters.')
            : labels.noResults}</p>}
          <HotelGrid items={results} language={language} labels={labels} search={search} />
        </>
      )}
      {(history.length > 0 || next) && <nav className="aura-pages" aria-label={ru ? 'Страницы каталога' : 'Catalogue pages'}>
        <button type="button" className="aura-quiet-button" disabled={!history.length || pending}
          onClick={() => move(history.slice(0, -1))}>{ru ? 'Назад' : 'Previous'}</button>
        <button type="button" className="aura-button" disabled={!next || pending || isFetching || isError}
          onClick={() => next && move([...history, next])}>{ru ? 'Далее' : 'Next'}</button>
      </nav>}
    </div>
  )
}
