import React, { useRef, useState } from 'react'
import { ChoiceField } from '../../../shared/fields/ChoiceField'
import { amenityGroups, amenityNames, propertyTypes } from '../../../shared/hotel/catalog'
import type { Language, PropertyType, Amenity } from '../../../shared/hotel/catalog'
import { useEditHotelMutation } from '../api'
import type { Inventory } from '../api'
import { ManagedCity, cityInput } from './CityField'

type Props = { hotel: Inventory, language: Language, onSaved: (saved: boolean) => void }
type Row = { key: string, room?: Inventory['rooms'][number] }

export function HotelEditor({ hotel,language,onSaved }: Props) {
  const ru = language === 'ru'
  const [save,state] = useEditHotelMutation()
  const [message,setMessage] = useState('')
  const [rows,setRows] = useState<Row[]>(() => hotel.rooms.map(room => ({ key: room.id, room })))
  const next = useRef(0)
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const field = (name: string) => String(form.get(name) || '').trim()
    const result = await save({ ...hotel, ...cityInput(form), name: field('name'), stars: Number(field('stars')),
      type: field('type') as PropertyType, description: { ru: field('ru'), en: field('en') },
      rooms: rows.map(({ key,room }) => ({
        id: room?.id, name: { ru: field('ru-' + key), en: field('en-' + key) },
        maxGuests: Number(field('guests-' + key)), stock: Number(field('stock-' + key)),
        price: Number(field('price-' + key)), closed: form.has('closed-' + key),
        amenities: form.getAll('amenities-' + key) as Amenity[],
      })) })
    if (result.error) {
      const code = 'data' in result.error ? (result.error.data as { error?: string })?.error : ''
      setMessage(code === 'occupied' ? (ru ? 'Эта категория нужна для действующих броней. Сохраните её и проверьте количество номеров и гостей.' : 'An existing stay requires this category, stock and capacity.')
        : code === 'stale' ? (ru ? 'Данные изменились. Проверьте обновлённые поля.' : 'Data changed. Check refreshed values.')
          : code === 'duplicate' ? (ru ? 'Названия категорий должны отличаться.' : 'Category names must be distinct.')
            : (ru ? 'Не удалось сохранить. Проверьте данные.' : 'Check the form and try again.'))
    } else onSaved(true)
  }
  return <form className="aura-account-form" onSubmit={submit} onChange={() => { onSaved(false); setMessage('') }}>
    <p className="aura-form-note">{ru ? '* Обязательные поля. Остальные можно пропустить.' : '* Required fields. Other fields are optional.'}</p>
    <fieldset className="aura-admin-group">
      <legend>{ru ? 'Об отеле' : 'Hotel details'}</legend>
      <div className="aura-admin-fields">
        <label>{ru ? 'Название' : 'Name'} *<input name="name" required maxLength={120} defaultValue={hotel.name} /></label>
        <ManagedCity language={language} hotel={hotel} />
        <ChoiceField label={ru ? 'Тип размещения' : 'Property type'} name="type" required defaultValue={hotel.type}
          options={Object.entries(propertyTypes).map(([value, name]) => ({ value, label: name[language] }))} />
        <ChoiceField label={ru ? 'Звёзды' : 'Stars'} name="stars" required defaultValue={String(hotel.stars)}
          options={[{ value: '0', label: ru ? 'Не указано' : 'Unspecified' },
            ...[3,4,5].map(n => ({ value: String(n), label: n + ' ★' }))]} />
        {(['ru','en'] as const).map(lang => <label key={lang}>{ru ? 'Описание' : 'Description'} · {lang.toUpperCase()} *
          <textarea name={lang} required rows={4} maxLength={4000} defaultValue={hotel.description[lang]} /></label>)}
      </div>
    </fieldset>
    {rows.map(({ key,room },index) => <fieldset key={key} className="aura-admin-group">
      <legend>{ru ? 'Категория' : 'Category'} {index+1} · {room?.name[language] ?? (ru ? 'Новая' : 'New')}</legend>
      {room && <small>{ru ? 'Сегодня занято' : 'Reserved tonight'} {room.occupied} / {room.stock}</small>}
      <div className="aura-admin-fields">
        {(['ru','en'] as const).map(lang => <label key={lang}>{ru ? 'Название номера' : 'Room name'} · {lang.toUpperCase()} *
          <input name={lang+'-'+key} defaultValue={room?.name[lang]} required maxLength={80} /></label>)}
        <label>{ru ? 'Цена за ночь, ₽' : 'Rate per night, ₽'} *<input type="number" min={1} max={10000000} name={'price-'+key} defaultValue={room?.price} required /></label>
        <label>{ru ? 'Количество номеров' : 'Units'} *<input type="number" min={1} max={10000} name={'stock-'+key} defaultValue={room?.stock ?? 5} required /></label>
        <ChoiceField label={ru ? 'Гостей в номере' : 'Guests per room'} name={'guests-'+key} required defaultValue={String(room?.maxGuests ?? 2)}
          options={[1,2,3,4,5,6].map(n => ({ value: String(n), label: String(n) }))} />
      </div>
      <div className="aura-admin-choices">
        {amenityGroups.room.map(a => <label key={a}><input type="checkbox" name={'amenities-'+key} value={a}
          defaultChecked={room?.amenities.includes(a)} />{amenityNames[a][language]}</label>)}
        <label><input type="checkbox" name={'closed-'+key} defaultChecked={room?.closed} />
          {ru ? 'Закрыть для новых бронирований' : 'Close to new bookings'}</label>
      </div>
      {rows.length > 1 && <button className="aura-quiet-button" type="button" disabled={state.isLoading}
        onClick={() => { setRows(rows.filter(r => r.key !== key)); onSaved(false) }}>
        {ru ? 'Убрать категорию' : 'Remove category'}</button>}
    </fieldset>)}
    <button className="aura-quiet-button" type="button" disabled={state.isLoading || rows.length >= 12}
      onClick={() => { setRows([...rows,{ key: 'new-' + next.current++ }]); onSaved(false) }}>
      {ru ? 'Добавить категорию номера' : 'Add a room category'}</button>
    {message && <p role="alert">{message}</p>}
    <button className="aura-button" disabled={state.isLoading} type="submit">{ru ? 'Сохранить изменения' : 'Save changes'}</button>
  </form>
}
