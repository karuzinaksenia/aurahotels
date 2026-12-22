import React, { useEffect, useRef, useState } from 'react'
import { Global } from '@emotion/react'
import { styles } from './styles'
import { Link } from 'react-router-dom'
import { LuSparkles, LuX } from 'react-icons/lu'

import { supportCopy } from '../support/supportCopy'
import { isDisabled } from '../../app/api/baseApi'
import { useSearchHotelsQuery } from '../catalog/api'
import { useCurrency } from '../../shared/currency/currency'
import { formatMoney } from '../../shared/currency/money'
import type { CatalogToolProps } from '../CatalogTools'
import { useSearchWithAiAgentMutation, type AgentResponse } from './api'
import { readStay } from '../../shared/search/readStay'

const texts = {
  ru: {
    title: 'ИИ-агент', description: 'Опишите, какой отель ищете. Агент подберёт варианты из каталога Aura Hotels.',
    label: 'Ваш запрос', send: 'Подобрать отель', sending: 'Ищем варианты…', close: 'Закрыть панель ИИ-агента',
    examples: ['В Париже со спа до 160 000 ₽ за ночь', 'В Лондоне с завтраком и рядом с метро', 'Курорт у пляжа с бассейном'],
    powered: 'Подбор GigaChat',
    offline: 'GigaChat сейчас недоступен. Воспользуйтесь фильтрами каталога.',
    empty: 'По распознанным условиям ничего не нашлось. Попробуйте поменять город, бюджет или удобства.',
    perNight: 'за ночь',
  },
  en: {
    title: 'AI agent', description: 'Describe your ideal stay. The agent searches the Aura Hotels catalogue.',
    label: 'Your request', send: 'Find my hotel', sending: 'Finding options…', close: 'Close AI agent panel',
    examples: ['In Paris with a spa under 160,000 RUB per night', 'In London with breakfast near a metro station', 'A resort near a beach with a pool'],
    powered: 'Selected by GigaChat',
    offline: 'GigaChat is unavailable right now. Use the catalogue filters.',
    empty: 'No hotels match the criteria we recognised. Try changing the city, budget or amenities.',
    perNight: 'per night',
  },
}

export default function AgentTool({ aiEnabled, ...props }: CatalogToolProps) {
  return aiEnabled ? <EnabledTool {...props} /> :
    <span role="status" className="aura-muted">{supportCopy[props.language].unavailable}</span>
}

type Props = Omit<CatalogToolProps, 'aiEnabled'>
function EnabledTool(props: Props) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  return <>
    <Global styles={styles} />
    <button type="button" ref={button} className="aura-button aura-ai-agent-trigger"
      aria-expanded={open} aria-controls={open ? 'aura-ai-agent' : undefined}
      onClick={() => setOpen(!open)}>
      <LuSparkles aria-hidden="true" />{texts[props.language].title}
    </button>
    {open && <AiAgent {...props} key={props.search} close={() => {
      setOpen(false)
      button.current?.focus()
    }} />}
  </>
}

function AiAgent({ language, hotelUrl, search, close }: Props & { close: () => void }) {
  const currency = useCurrency()
  const text = texts[language]
  const [message, setMessage] = useState('')
  const [response, setResponse] = useState<AgentResponse>()
  const [submit, { isLoading, error: submitError }] = useSearchWithAiAgentMutation()
  const input = useRef<HTMLTextAreaElement>(null)

  useEffect(() => { input.current?.focus() }, [])

  const ids = response?.hotelIds
  const { currentData, isFetching, isError } = useSearchHotelsQuery({
    ...readStay(new URLSearchParams(search)), ids, limit: 5,
  }, { skip: !ids?.length })
  const matches = currentData?.items ?? []

  async function searchHotelsWithAssistant(event: React.FormEvent) {
    event.preventDefault()
    const question = message.trim()
    if (!question || isLoading) return

    setResponse(undefined)
    try {
      setResponse(await submit({ message: question, language }).unwrap())
    } catch {
      // The mutation exposes its error below. No automatic search after a rejection.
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
      {submitError && <p role="alert">{text.offline}</p>}
      {response && (
        <div className="aura-ai-agent-reply" role="status">
          {response.mode === 'gigachat' && <strong>{text.powered}</strong>}
          <p>{isFetching ? text.sending : isError ? (language === 'ru' ? 'Не удалось загрузить отели.' : 'Unable to load hotels.')
            : ids?.length && !matches.length ? text.empty : response.reply}</p>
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
