import { StayDates } from './StayDates'
import React, { FormEvent, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { LuCompass, LuSearch } from 'react-icons/lu'
import { localDate } from '../hotel/catalog'
import type { Language, Text } from '../hotel/catalog'
import { useSearchOptionsQuery } from '../../features/catalog/api'
import { catalogUrl } from '../routes'
import { DestinationInput, resolveDestination } from './DestinationInput'
import { readStay } from './readStay'

export function StaySearch({ language, labels, home = false }: { language: Language, labels: Text, home?: boolean }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [error, setError] = useState('')
  const { data } = useSearchOptionsQuery()
  const stay = readStay(params)
  const destination = params.get('destination') || ''

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const next = new URLSearchParams()
    const checkIn = String(values.get('checkIn') || '')
    const checkOut = String(values.get('checkOut') || '')

    if ((checkIn || checkOut) && (!checkIn || !checkOut || checkOut <= checkIn)) {
      setError(labels.invalidDates)
      return
    }

    for (const [key, value] of values) {
      if (typeof value === 'string' && value.trim()) {
        next.set(key, key === 'destination' ? resolveDestination(value, language, data) : value.trim())
      }
    }
    const trip = params.get('trip')
    if (trip && !next.has('destination')) next.set('trip', trip)

    setError('')
    if (home) {
      navigate({ pathname: catalogUrl, search: next.toString() })
      return
    }

    setParams(next, { preventScrollReset: true })
    document.getElementById('catalogue')?.scrollIntoView()
  }

  return (
    <div className={home ? 'aura-search-wrap aura-home-search' : 'aura-search-wrap'}>
      {home && <h2>{language === 'ru' ? 'Ваша поездка' : 'Your trip'}<LuCompass aria-hidden="true" /></h2>}
      <form className="aura-search" key={params.toString()} onSubmit={submit}>
        <DestinationInput key={language} language={language} label={labels.destination} initial={destination} data={data} />
        <StayDates language={language} labels={{ checkIn: labels.arrival, checkOut: labels.departure }}
          today={localDate()} initial={{ checkIn: stay.checkIn, checkOut: stay.checkOut }} onChange={() => setError('')} />
        <label>
          <span>{labels.guests}</span>
          <input name="guests" type="number" inputMode="numeric" min="1" step="1" defaultValue={stay.guests} required />
        </label>
        <button type="submit" className="aura-button"><LuSearch aria-hidden="true" />{labels.search}</button>
      </form>
      {error && <p className="aura-search-error" role="alert">{error}</p>}
    </div>
  )
}
