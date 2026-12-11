import React, { useEffect, useId, useRef, useState } from 'react'
import { LuChevronDown } from 'react-icons/lu'

import type { Hotel, Language } from '../../aura-catalog'
import { cityCountries } from '../../aura-filter'

type Destination = { id: string, label: string, aliases: string[], kind: 'city' | 'country' | 'all' }
const commonNames: Record<string, string[]> = {
  US: ['США', 'USA', 'US', 'Соединённые Штаты Америки'],
  GB: ['UK', 'Англия', 'England', 'United Kingdom', 'Великобритания'],
}

function cleaned(value: string) {
  return value.trim().toLocaleLowerCase().replace(/ё/g, 'е')
}

function choices(language: Language, hotels: readonly Hotel[]): Destination[] {
  const regions = new Intl.DisplayNames([language], { type: 'region' })
  const alternative = new Intl.DisplayNames([language === 'ru' ? 'en' : 'ru'], { type: 'region' })
  const cities = [...new Map(hotels.map(hotel => [hotel.city, hotel])).values()].map((hotel): Destination => ({
    id: hotel.city, label: language === 'ru' ? hotel.cityRu : hotel.cityEn, aliases: [hotel.cityRu, hotel.cityEn], kind: 'city',
  }))
  const countryCodes = hotels.flatMap(hotel => {
    const code = hotel.country ?? cityCountries[hotel.city]
    return code ? [code] : []
  })
  const countries = [...new Set(countryCodes)].map((code): Destination => ({
    id: 'country:' + code,
    label: language === 'ru' && code === 'US' ? 'США' : regions.of(code) ?? code,
    aliases: [regions.of(code) ?? code, alternative.of(code) ?? code, ...(commonNames[code] ?? [])],
    kind: 'country',
  }))

  return [...cities, ...countries].sort((first, second) => first.label.localeCompare(second.label, language))
}

export function resolveDestination(value: string, language: Language, hotels: readonly Hotel[]) {
  const name = cleaned(value)
  if (!name) return ''
  const options = choices(language, hotels)
  const exact = options.find(option => [option.id, option.label, ...option.aliases].some(alias => cleaned(alias) === name))
  if (exact) return exact.id
  const matching = options.filter(option => [option.label, ...option.aliases].some(alias => cleaned(alias).startsWith(name)))
  return matching.length === 1 ? matching[0].id : value.trim()
}

export function DestinationInput({ language, label, initial, hotels }: { language: Language, label: string, initial: string, hotels: readonly Hotel[] }) {
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  const options = choices(language, hotels)
  const selected = options.find(option => option.id === resolveDestination(initial, language, hotels))
  const [value, setValue] = useState(selected?.label ?? initial)
  const [destinationId, setDestinationId] = useState(selected?.id ?? '')
  const [mode, setMode] = useState<'all' | 'matches' | null>(null)
  const [active, setActive] = useState(-1)
  const query = cleaned(value)
  const allLabel = language === 'ru' ? 'Все направления' : 'All destinations'
  const allOption: Destination = { id: '', label: allLabel, aliases: [], kind: 'all' }
  const matching = mode === 'matches' && query
    ? options.filter(option => cleaned(option.label).startsWith(query))
    : [allOption, ...options]
  const visible = mode !== null && matching.length > 0

  useEffect(() => {
    if (visible && active >= 0) document.getElementById(id + '-' + active)?.scrollIntoView({ block: 'nearest' })
  }, [active, id, visible])

  function close() {
    setMode(null)
    setActive(-1)
  }

  function select(option: Destination) {
    setValue(option.id ? option.label : '')
    setDestinationId(option.id)
    close()
  }

  return (
    <div className="aura-destination" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) close()
    }}>
      <label htmlFor={id}>{label}</label>
      <div className="aura-destination-field">
        <input id={id} ref={field} role="combobox" aria-autocomplete="list" aria-expanded={visible}
          aria-controls={visible ? id + '-options' : undefined}
          aria-activedescendant={visible && active >= 0 ? id + '-' + active : undefined}
          autoComplete="off" maxLength={100} value={value}
          placeholder={language === 'ru' ? 'Город или страна' : 'City or country'}
          onFocus={() => setMode('all')}
          onClick={() => { if (!mode) setMode('all') }}
          onChange={event => {
            setValue(event.target.value)
            setDestinationId('')
            setActive(-1)
            setMode('matches')
          }}
          onKeyDown={event => {
            if (event.key === 'Escape' && visible) {
              event.preventDefault()
              close()
            } else if (matching.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
              event.preventDefault()
              if (!mode) setMode('all')
              setActive(index => event.key === 'ArrowDown'
                ? (index + 1) % matching.length
                : (index < 0 ? matching.length - 1 : (index - 1 + matching.length) % matching.length))
            } else if (event.key === 'Enter' && visible && active >= 0) {
              event.preventDefault()
              select(matching[active])
            }
          }} />
        <button type="button" className="aura-destination-toggle" aria-expanded={visible}
          aria-controls={visible ? id + '-options' : undefined}
          aria-label={language === 'ru' ? 'Список городов и стран' : 'List of cities and countries'}
          onMouseDown={event => event.preventDefault()} onClick={() => {
            if (visible) close()
            else {
              field.current?.focus()
              setMode('all')
            }
          }}>
          <LuChevronDown aria-hidden="true" />
        </button>
      </div>
      <input type="hidden" name="destination" value={destinationId || value} />
      {visible && (
        <ul className="aura-destination-options" id={id + '-options'} role="listbox" aria-label={label}>
          {matching.map((option, index) => (
            <li key={option.id} id={id + '-' + index} role="option" aria-selected={index === active}
              onMouseDown={event => event.preventDefault()} onClick={() => select(option)}>
              <span>{option.label}</span>
              {option.kind !== 'all' && <small>{option.kind === 'city' ? (language === 'ru' ? 'Город' : 'City') : (language === 'ru' ? 'Страна' : 'Country')}</small>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
