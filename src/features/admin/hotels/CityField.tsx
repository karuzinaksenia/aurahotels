import React, { useEffect, useMemo, useRef, useState } from 'react'
import cities from '../../catalog/data/aura-cities.json'
import countries from '../../catalog/data/aura-countries.json'
import type { Language } from '../../../shared/hotel/catalog'
import type { City } from '../../catalog/filters/filters'
import { useCitiesQuery, useSearchOptionsQuery } from '../../catalog/api'
import { ChoiceField } from '../../../shared/fields/ChoiceField'

type Props = { language: Language, initial?: string, onChange?: () => void }

export function cityInput(values: FormData) {
  const field = (key: string) => String(values.get(key) ?? '').trim()
  const city = field('city')
  return city === 'new' ? { city, newCity: {
    cityRu: field('cityRu'), cityEn: field('cityEn') || undefined, country: field('country'),
  } } : { city }
}

export function ManagedCity({ language, hotel }: { language: Language, hotel?: City }) {
  const { data } = useSearchOptionsQuery()
  const [query, setQuery] = useState('')
  const { currentData } = useCitiesQuery(query.trim(), { skip: !query.trim() })
  const extra = [...(data?.cities ?? []), ...(currentData ?? [])]
  if (hotel?.city.startsWith('custom-')) extra.push(hotel)
  return <div>
    {data?.moreCities && <label>{language === 'ru' ? 'Найти город' : 'Find a city'}
      <input type="search" maxLength={90} value={query} onChange={e => setQuery(e.target.value)} />
    </label>}
    <CityField language={language} initial={hotel?.city} extra={extra} />
  </div>
}

export function CityField({ language, initial, onChange, extra = [] }: Props & { extra?: City[] }) {
  const ru = language === 'ru'
  const [value,setValue] = useState(initial ?? '')
  const [selected,setSelected] = useState<City>()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const form = ref.current?.closest('form')
    const reset = () => { setValue(initial ?? ''); setSelected(undefined) }
    form?.addEventListener('reset',reset)
    return () => form?.removeEventListener('reset',reset)
  }, [initial])
  const regions = useMemo(() => new Intl.DisplayNames([language], { type: 'region' }), [language])
  const options = useMemo(() => {
    const all = new Map<string,Omit<City,'city'>>(Object.entries(cities))
    for (const city of extra) if (city.country) all.set(city.city,city)
    if (selected) all.set(selected.city,selected)
    const list = Array.from(all, ([value, city]) => ({
      value, label: (ru ? city.cityRu : city.cityEn) + ', ' + regions.of(city.country),
    }))
    list.sort((a, b) => a.label.localeCompare(b.label, language))
    return [{ value: '', label: ru ? 'Выберите город' : 'Select a city' },
      { value: 'new', label: ru ? '+ Добавить город' : '+ Add a city' }, ...list]
  }, [language, ru, extra, selected, regions])
  return <div ref={ref} className="aura-admin-city">
    <ChoiceField name="city" label={ru ? 'Город' : 'City'} value={value}
      options={options} onChange={code => {
        setValue(code)
        setSelected(extra.find(c => c.city === code))
        onChange?.()
      }} required validationMessage={ru ? 'Выберите город из списка.' : 'Select a city from the list.'} />
    {value === 'new' && <>
      <label>{ru ? 'Название города' : 'City name'} *<input name="cityRu" required maxLength={90} /></label>
      <label>{ru ? 'По-английски · необязательно' : 'English name · optional'}<input name="cityEn" maxLength={90} /></label>
      <ChoiceField name="country" label={ru ? 'Страна' : 'Country'} required defaultValue=""
        validationMessage={ru ? 'Выберите страну' : 'Select a country'}
        options={[{ value: '', label: ru ? 'Выберите страну' : 'Select a country' },
          ...countries.map(value => ({ value, label: regions.of(value) })).sort((a,b) => a.label.localeCompare(b.label,language))]} />
    </>}
    {initial && !options.some(o => o.value === initial) && value === initial &&
      <small>{ru ? 'Проверьте прежнее значение' : 'Check the previous value'} · {initial}</small>}
  </div>
}
