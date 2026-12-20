import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LuSparkles, LuX } from 'react-icons/lu'

import { supportCopy } from '../../shared/supportCopy'
import { isDisabled, useSearchWithAiAgentMutation, useSearchHotelsQuery } from '../../__data__/api'
import type { Amenity, Language } from '../../aura-catalog'
import { useCurrency } from '../../aura-currency'
import { formatMoney } from '../../aura-money'
import type { City, SearchQuery } from '../../aura-filter'
import { readStay } from '../../shared/search/readStay'

const texts = {
  ru: {
    title: 'ИИ-агент', description: 'Опишите, какой отель ищете. Агент подберёт варианты из каталога Aura Hotels.',
    label: 'Ваш запрос', send: 'Подобрать отель', sending: 'Ищем варианты…', close: 'Закрыть панель ИИ-агента',
    examples: ['В Париже со спа до 160 000 ₽ за ночь', 'В Лондоне с завтраком и рядом с метро', 'Курорт у пляжа с бассейном'],
    powered: 'Подбор GigaChat', catalogue: 'Поиск по каталогу',
    noKey: 'GigaChat ещё не настроен. Ниже работает обычный поиск по поддерживаемым условиям.',
    offline: 'GigaChat сейчас недоступен. Ниже работает обычный поиск по поддерживаемым условиям.',
    refine: 'Укажите город, бюджет или удобства из примеров.',
    empty: 'По распознанным условиям ничего не нашлось. Попробуйте поменять город, бюджет или удобства.',
    found: 'Варианты по распознанным условиям:', perNight: 'за ночь',
  },
  en: {
    title: 'AI agent', description: 'Describe your ideal stay. The agent searches the Aura Hotels catalogue.',
    label: 'Your request', send: 'Find my hotel', sending: 'Finding options…', close: 'Close AI agent panel',
    examples: ['In Paris with a spa under 160,000 RUB per night', 'In London with breakfast near a metro station', 'A resort near a beach with a pool'],
    powered: 'Selected by GigaChat', catalogue: 'Catalogue search',
    noKey: 'GigaChat is not configured yet. Standard catalogue search is available below.',
    offline: 'GigaChat is unavailable right now. Standard catalogue search is available below.',
    refine: 'Enter a city, budget or amenities from the examples.',
    empty: 'No hotels match the criteria we recognised. Try changing the city, budget or amenities.',
    found: 'Hotels matching the criteria we recognised:', perNight: 'per night',
  },
}

const patterns: [Amenity, RegExp][] = [
  ['pool', /бассейн|\bpool\b/i],
  ['spa', /\bspa\b|(?:^|\s)спа(?:\s|$|[,.!])/i],
  ['breakfast', /завтрак|\bbreakfast\b/i],
  ['metro', /метро|\bmetro\b|\bsubway\b|\btube\b/i],
  ['beach', /пляж|у моря|\bbeach\b|\bseaside\b/i],
  ['parking', /парковк|\bparking\b/i],
  ['pets', /с животн|с собак|pet.friendly|pets allowed/i],
  ['kitchen', /кухн|\bkitchen\b/i],
  ['wifi', /wi[\s-]?fi|интернет/i],
  ['fitness', /фитнес|\bfitness\b|\bgym\b/i],
]

function fallbackFilters(message: string, cities: readonly City[]): SearchQuery | undefined {
  const subject = message.toLocaleLowerCase()
  const city = cities.find(hotel => {
    const stem = hotel.cityRu.toLocaleLowerCase().replace(/[аяеи]$/, '')
    return subject.includes(stem) || subject.includes(hotel.cityEn.toLocaleLowerCase())
  })?.city
  const budget = subject.match(/(?:до\s+|up to\s+|under\s+|below\s+)(\d+(?:[ ,\u00a0]\d{3})*)(?:\s*(тыс\.?|[кk]))?/i)
  const maxPrice = budget ? Number(budget[1].replace(/\D/g, '')) * (budget[2] ? 1000 : 1) : undefined
  const amenities = patterns.filter(([, pattern]) => pattern.test(subject)).map(([amenity]) => amenity)
  const resort = /курорт|\bresort\b/i.test(subject)

  if (!city && maxPrice === undefined && amenities.length === 0 && !resort) {
    return undefined
  }
  return { maxPrice, amenities, types: resort ? ['resort'] : [], destination: city }
}

export function AiAgent({ language, hotelUrl, search, close, cities }: {
  cities: City[]
  language: Language
  hotelUrl: (id: string) => string
  search: string
  close: () => void
}) {
  const currency = useCurrency()
  const text = texts[language]
  const [message, setMessage] = useState('')
  const [response, setResponse] = useState<{ reply: string, hotelIds?: string[], fallback?: SearchQuery, mode: 'gigachat' | 'catalogue', missingKey?: boolean }>()
  const [submit, { isLoading, error: submitError }] = useSearchWithAiAgentMutation()
  const input = useRef<HTMLTextAreaElement>(null)

  useEffect(() => { input.current?.focus() }, [])

  const ids = response?.hotelIds
  const { currentData, isFetching, isError } = useSearchHotelsQuery({
    ...readStay(new URLSearchParams(search)), ...response?.fallback, ids, limit: 5,
  }, { skip: !ids?.length && !response?.fallback })
  const matches = currentData?.items ?? []

  async function searchHotelsWithAssistant(event: React.FormEvent) {
    event.preventDefault()
    const question = message.trim()
    if (!question || isLoading) return

    setResponse(undefined)
    try {
      setResponse(await submit({ message: question, language }).unwrap())
    } catch (error) {
      if (isDisabled(error)) return
      const missingKey = typeof error === 'object' && error !== null && 'data' in error
        && typeof error.data === 'object' && error.data !== null && 'error' in error.data
        && error.data.error === 'gigachat_not_configured'
      const fallback = fallbackFilters(question, cities)
      setResponse({ fallback, reply: fallback ? text.found : text.refine, mode: 'catalogue', missingKey })
    }
  }

  if (isDisabled(submitError)) return <p role="status">{supportCopy[language].unavailable}</p>
  return (
    <section className="aura-ai-agent" id="aura-ai-agent" aria-labelledby="aura-ai-agent-title">
      <div className="aura-ai-agent-head">
        <h2 id="aura-ai-agent-title"><LuSparkles aria-hidden="true" />{text.title}</h2>
        <button type="button" className="aura-filter-shortcut" aria-label={text.close} onClick={close}><LuX aria-hidden="true" /></button>
      </div>
      <p>{text.description}</p>
      <div className="aura-ai-agent-examples">
        {text.examples.map(example => <button key={example} type="button" disabled={isLoading} onClick={() => { setMessage(example); input.current?.focus() }}>{example}</button>)}
      </div>
      <form className="aura-ai-agent-form" onSubmit={searchHotelsWithAssistant}>
        <label><span>{text.label}</span>
          <textarea ref={input} rows={2} value={message} maxLength={500} required disabled={isLoading} onChange={event => setMessage(event.target.value)} />
        </label>
        <button type="submit" className="aura-button" disabled={isLoading || !message.trim()}>{text.send}</button>
      </form>
      {isLoading && <p role="status">{text.sending}</p>}
      {response && (
        <div className="aura-ai-agent-reply" role="status">
          <strong>{response.mode === 'gigachat' ? text.powered : text.catalogue}</strong>
          {response.mode === 'catalogue' && <p className="aura-muted">{response.missingKey ? text.noKey : text.offline}</p>}
          <p>{isFetching ? text.sending : isError ? (language === 'ru' ? 'Не удалось загрузить отели.' : 'Unable to load hotels.')
            : (ids?.length || response.fallback) && !matches.length ? text.empty : response.reply}</p>
          {matches.length > 0 && (
            <ul>{matches.map(hotel => {
              const id = hotel.id
              return (
                <li key={id}><Link to={{ pathname: hotelUrl(id), search }}>{hotel.name}</Link>
                  <span>{language === 'ru' ? hotel.cityRu : hotel.cityEn} · {formatMoney(hotel.price, language, currency)} {text.perNight}</span>
                </li>
              )
            })}</ul>
          )}
        </div>
      )}
    </section>
  )
}
