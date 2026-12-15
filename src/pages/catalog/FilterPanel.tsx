import React from 'react'

import { amenityGroups, amenityNames, propertyTypes } from '../../aura-catalog'
import type { Amenity, Hotel, Language, Text } from '../../aura-catalog'
import { initialFilters, sortOptions } from '../../aura-filter'
import type { Filters, Sort } from '../../aura-filter'
import { useCurrency } from '../../aura-currency'
import { fromRub, toRub } from '../../aura-money'

type Choice<T> = { value: T, label: string }

function Checks<T extends string | number>({
  title, choices, selected, change,
}: {
  title: string
  choices: Choice<T>[]
  selected: readonly T[]
  change: (values: T[]) => void
}) {
  return (
    <fieldset className="aura-checks">
      <legend>{title}</legend>
      {choices.map(({ value, label }) => (
        <label key={value}>
          <input type="checkbox" checked={selected.includes(value)}
            onChange={event => change(event.target.checked ? [...selected, value] : selected.filter(item => item !== value))} />
          {label}
        </label>
      ))}
    </fieldset>
  )
}

export function FilterPanel({ language, labels, filters, setFilters, opened, hotels }: {
  language: Language
  labels: Text
  filters: Filters
  setFilters: React.Dispatch<React.SetStateAction<Filters>>
  opened: boolean
  hotels: readonly Hotel[]
}) {
  const currency = useCurrency()
  const invalidPrice = filters.minPrice !== undefined && filters.maxPrice !== undefined && filters.minPrice > filters.maxPrice
  const amenities = (keys: readonly Amenity[]) => keys.map(value => ({ value, label: amenityNames[value][language] }))
  const numberLabel = new Intl.NumberFormat(language)
  const update = (patch: Partial<Filters>) => setFilters(current => ({ ...current, ...patch }))
  const priceLimit = Math.ceil(Math.max(0, ...hotels.flatMap(hotel => hotel.rooms?.map(room => room.price) ?? [hotel.price])) / 5000) * 5000
  const distanceLimit = Math.ceil(Math.max(30, ...hotels.map(hotel => hotel.distance ?? 0)) / 5) * 5
  const rangeEnd = currency === 'RUB' ? priceLimit : Math.ceil(fromRub(priceLimit, currency))

  function displayPrice(value: number | undefined) {
    return value === undefined ? '' : fromRub(value, currency)
  }

  function editPrice(value: string) {
    return value === '' ? undefined : toRub(Number(value), currency)
  }

  function editAmenities(group: readonly Amenity[], values: Amenity[]) {
    setFilters(current => ({
      ...current,
      amenities: [...current.amenities.filter(amenity => !group.includes(amenity)), ...values],
    }))
  }

  return (
    <aside id="aura-filters" className="aura-filters" hidden={!opened} aria-label={labels.filters}>
      <div className="aura-filter-title"><button type="button" onClick={() => setFilters(initialFilters)}>{labels.reset}</button></div>
      <div className="aura-filter-groups">
        <label className="aura-sort">
          <span>{labels.sort}</span>
          <select value={filters.sort} onChange={event => update({ sort: event.target.value as Sort })}>
            {sortOptions.map(option => <option key={option} value={option}>{labels[option]}</option>)}
          </select>
        </label>
        <fieldset>
          <legend>{labels.price}</legend>
          <div className="aura-price-range">
            <label>{labels.min}, {currency}<input type="number" min="0" step="any" value={displayPrice(filters.minPrice)}
              onChange={event => update({ minPrice: editPrice(event.target.value) })} aria-invalid={invalidPrice} /></label>
            <label>{labels.max}, {currency}<input type="number" min="0" step="any" value={displayPrice(filters.maxPrice)}
              onChange={event => update({ maxPrice: editPrice(event.target.value) })} aria-invalid={invalidPrice} /></label>
          </div>
          <input type="range" min="0" max={rangeEnd} step="any" aria-label={labels.price + ' · ' + labels.max + ', ' + currency}
            value={filters.maxPrice === undefined ? rangeEnd : fromRub(filters.maxPrice, currency)}
            onChange={event => update({ maxPrice: editPrice(event.target.value) })} />
          {invalidPrice && <p className="aura-search-error" role="alert">{labels.invalidPrice}</p>}
        </fieldset>
        <Checks title={labels.property} selected={filters.types}
          choices={(Object.keys(propertyTypes) as (keyof typeof propertyTypes)[]).map(value => ({ value, label: propertyTypes[value][language] }))}
          change={types => update({ types })} />
        <fieldset>
          <legend>{labels.distance}</legend>
          <div className="aura-distance">
            <input type="number" min="0" max={distanceLimit} step="0.5" aria-label={labels.distance}
              value={filters.maxDistance ?? distanceLimit}
              onChange={event => update({ maxDistance: event.target.value ? Number(event.target.value) : undefined })} />
            <span>{labels.km}</span>
          </div>
          <input type="range" min="0" max={distanceLimit} step="0.5" aria-label={labels.distance + ' · ' + labels.max}
            value={filters.maxDistance ?? distanceLimit} onChange={event => update({ maxDistance: Number(event.target.value) })} />
          <label className="aura-metro"><input type="checkbox" checked={filters.amenities.includes('metro')}
            onChange={event => editAmenities(['metro'], event.target.checked ? ['metro'] : [])} /> {amenityNames.metro[language]}</label>
        </fieldset>
        {([['hotel', labels.atHotel], ['room', labels.inRoom], ['policy', labels.policy]] as const).map(([group, title]) => (
          <Checks key={group} title={title} choices={amenities(amenityGroups[group])} selected={filters.amenities}
            change={values => editAmenities(amenityGroups[group], values.filter(value => (amenityGroups[group] as readonly Amenity[]).includes(value)))} />
        ))}
        <Checks title={labels.stars} selected={filters.stars}
          choices={[5, 4, 3, 2, 1, 0].map(value => ({ value, label: value ? `${value} ★` : language === 'ru' ? 'Без звёзд' : 'Unrated' }))}
          change={stars => update({ stars })} />
        <fieldset className="aura-checks">
          <legend>{labels.rating}</legend>
          <label><input type="radio" name="aura-rating" checked={filters.minRating === undefined}
            onChange={() => update({ minRating: undefined })} />{labels.anyRating}</label>
          {[4.8, 4.5, 4, 3.5].map(value => (
            <label key={value}>
              <input type="radio" name="aura-rating" checked={filters.minRating === value}
                onChange={() => update({ minRating: value })} />
              {numberLabel.format(value)} {labels.above}
            </label>
          ))}
        </fieldset>
      </div>
    </aside>
  )
}
