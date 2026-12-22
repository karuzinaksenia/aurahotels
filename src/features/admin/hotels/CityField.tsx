import React, { useMemo } from 'react'
import cities from '../../catalog/data/aura-cities.json'
import type { Language } from '../../../shared/hotel/catalog'
import { ChoiceField } from '../../../shared/fields/ChoiceField'

type Props = { language: Language, initial?: string, onChange?: () => void }

export function CityField({ language, initial, onChange }: Props) {
  const ru = language === 'ru'
  const options = useMemo(() => {
    const regions = new Intl.DisplayNames([language], { type: 'region' })
    const list = Object.entries(cities).map(([value, city]) => ({
      value, label: (ru ? city.cityRu : city.cityEn) + ', ' + regions.of(city.country),
    }))
    list.sort((a, b) => a.label.localeCompare(b.label, language))
    return [{ value: '', label: ru ? 'Выберите город' : 'Select a city' }, ...list]
  }, [language, ru])
  return <div className="aura-admin-city">
    <ChoiceField name="city" label={ru ? 'Город' : 'City'} defaultValue={initial ?? ''}
      options={options} onChange={onChange} required
      validationMessage={ru ? 'Выберите город из списка.' : 'Select a city from the list.'} />
    {initial && !Object.prototype.hasOwnProperty.call(cities, initial) &&
      <small>{ru ? 'Проверьте прежнее значение' : 'Check the previous value'} · {initial}</small>}
  </div>
}
