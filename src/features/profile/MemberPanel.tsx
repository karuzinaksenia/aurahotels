import React, { useState } from 'react'
import { LuCamera, LuGift, LuPencil, LuCheck } from 'react-icons/lu'
import type { Account, Profile } from './api'
import { imageTypes, preparePhoto } from '../../shared/media/preparePhoto'
import type { Language } from '../../shared/hotel/catalog'

function Avatar({ avatar, name }: Pick<Profile, 'avatar' | 'name'>) {
  return avatar ? <img className="aura-avatar" src={avatar} alt="" /> :
    <span className="aura-avatar" aria-hidden="true">{name.trim().slice(0, 1).toUpperCase()}</span>
}

type ClubPolicy = {
  loyaltyProgram: boolean, birthdayBonus: boolean, birthdayBonusAmount: number,
  birthdayDaysBefore: number, birthdayDaysAfter: number,
}

function Club({ user, ru, policy }: { user: Account, ru: boolean, policy?: ClubPolicy }) {
  const showGift = policy?.birthdayBonus !== false && user.loyalty.birthday !== null
  const amount = (user.loyalty.birthday?.amount ?? policy?.birthdayBonusAmount ?? 3000).toLocaleString(ru ? 'ru' : 'en')
  const before = user.loyalty.birthday?.before ?? policy?.birthdayDaysBefore ?? 7
  const after = user.loyalty.birthday?.after ?? policy?.birthdayDaysAfter ?? 7
  const { level, discount, completed, next, gift, points } = user.loyalty
  const date = (value: string) => new Date(value).toLocaleDateString(ru ? 'ru' : 'en-GB', {
    day: 'numeric', month: 'short', timeZone: 'UTC',
  })
  return (
    <section className="aura-club" aria-label="Aura Club">
      <div className="aura-club-top"><strong>◈ AURA CLUB</strong><span>{level}</span></div>
      <div>
        {showGift && <p className="aura-balance"><strong>{points.toLocaleString(ru ? 'ru' : 'en')}</strong> {ru ? 'бонусов' : 'points'}</p>}
        <p>{showGift && (ru ? '1 бонус = 1 ₽ · ' : '1 point = ₽1 · ')}{ru ? 'Скидка' : 'Discount'} {discount}%</p>
      </div>
      <div>
        {next && <progress max={next} value={completed} aria-label={ru ? 'Завершённые бронирования' : 'Completed bookings'} />}
        <p>{ru ? 'Завершено бронирований' : 'Completed bookings'} · {completed}{next ? ' / ' + next + ' → ' + (next === 3 ? 'Silver' : 'Gold') : ''}</p>
        {showGift && <p className="aura-club-gift"><LuGift aria-hidden="true" />
          {gift ? (ru ? 'Бонусы ко дню рождения · ' + amount : amount + ' birthday points') + ' · ' + date(gift.from) + ' – ' + date(gift.until)
            : ru ? 'Добавьте дату рождения для получения бонусов · ' + amount : 'Add your birthday to get ' + amount + ' birthday points'}
        </p>}
        <details>
          <summary>{ru ? 'Условия программы' : 'Club terms'}</summary>
          <p>{ru ? 'Classic действует с регистрации. После 3 завершённых бронирований Silver даёт скидку 5%, после 10 — Gold даёт 10%. Бронь учитывается с даты выезда по Москве, если её не отменили.'
            : 'Start with Classic. Silver gives 5% off after 3 completed bookings, Gold gives 10% after 10. Bookings count from the departure date (Moscow time) unless cancelled.'}</p>
          {showGift && <p>{ru ? 'Подарок действует в день рождения по Москве. Дней до праздника — ' + before + ', после — ' + after + '. Бонусы списываются после скидки. При отмене они возвращаются до конца этого срока.'
            : 'The gift includes your birthday, ' + before + ' days before and ' + after + ' days after, Moscow time. Redeem after discounts. Cancelled stays refund points within this period.'}</p>}
        </details>
      </div>
    </section>
  )
}

export function MemberPanel({ user, language, save, policy }: {
  policy?: ClubPolicy,
  user: Account, language: Language, save: (profile: Profile) => Promise<unknown>,
}) {
  const ru = language === 'ru'
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [avatar, setAvatar] = useState(user.avatar)
  async function upload(file?: File) {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      setAvatar(await preparePhoto(file, 320, .85))
    } catch {
      setError(ru ? 'Выберите JPG, PNG или WebP до 5 МБ.' : 'Choose a JPG, PNG or WebP up to 5 MB.')
    } finally { setBusy(false) }
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const values = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await save({ name: String(values.get('name')).trim(), city: String(values.get('city')).trim(),
        birthday: String(values.get('birthday') || ''), avatar })
      setEditing(false)
      setSaved(true)
    } catch {
      setError(ru ? 'Не удалось сохранить профиль. Проверьте данные и повторите попытку.' : 'Could not save your profile. Check the details and try again.')
    } finally { setBusy(false) }
  }
  return (
    <div className="aura-member">
      <section className="aura-personal">
        <div className="aura-identity">
          <Avatar avatar={editing ? avatar : user.avatar} name={user.name} />
          <div><h2>{user.name}</h2><p>{user.email}</p>{user.city && <p>{user.city}</p>}</div>
        </div>
        {editing ? <form className="aura-account-form" onSubmit={submit}>
          <div className="aura-photo-actions">
            <label><LuCamera aria-hidden="true" />{ru ? 'Фото до 5 МБ' : 'Photo up to 5 MB'}
              <input type="file" accept={imageTypes.join(',')} disabled={busy} onChange={event => {
                upload(event.target.files?.[0])
                event.target.value = ''
              }} />
            </label>
            {avatar && <button type="button" disabled={busy} onClick={() => setAvatar('')}>{ru ? 'Убрать фото' : 'Remove photo'}</button>}
          </div>
          <label>{ru ? 'Имя' : 'Name'}<input name="name" required minLength={2} maxLength={80} defaultValue={user.name} autoComplete="name" /></label>
          <label>{ru ? 'Город' : 'City'}<input name="city" maxLength={80} defaultValue={user.city} autoComplete="address-level2" /></label>
          <label>{ru ? 'Дата рождения' : 'Date of birth'}<input type="date" name="birthday" defaultValue={user.birthday}
            autoComplete="bday" min="1900-01-01" max={user.today} readOnly={user.birthdayLocked} /></label>
          <small>{ru ? 'После первого списания подарка дату рождения изменить нельзя.' : 'Your birthday is locked after the first redemption.'}</small>
          {error && <p className="aura-booking-error" role="alert">{error}</p>}
          <div className="aura-profile-tabs">
            <button type="submit" className="aura-button" disabled={busy}>{ru ? 'Сохранить' : 'Save'}</button>
            <button type="button" className="aura-quiet-button" disabled={busy} onClick={() => setEditing(false)}>{ru ? 'Отмена' : 'Cancel'}</button>
          </div>
        </form> : <>
          {user.birthday && <p>{ru ? 'Дата рождения' : 'Birthday'} · {user.birthday.split('-').reverse().join('.')}</p>}
          {saved && <p role="status"><LuCheck aria-hidden="true" /> {ru ? 'Профиль сохранён' : 'Profile saved'}</p>}
          <button type="button" className="aura-quiet-button" onClick={() => {
            setAvatar(user.avatar); setSaved(false); setError(''); setEditing(true)
          }}><LuPencil aria-hidden="true" /> {ru ? 'Редактировать профиль' : 'Edit profile'}</button>
        </>}
      </section>
      {policy?.loyaltyProgram !== false && user.loyalty && user.loyalty.enabled !== false && <Club user={user} ru={ru} policy={policy} />}
    </div>
  )
}
