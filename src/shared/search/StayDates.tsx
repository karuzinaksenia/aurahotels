import React, { useEffect, useId, useRef, useState } from 'react'
import { LuArrowRight, LuCalendarDays, LuChevronLeft, LuChevronRight, LuMoon, LuX } from 'react-icons/lu'
import type { Language } from '../../aura-catalog'
import { chooseDate, dateText, duration, emptyDates, maskDate, monthGrid, parseDateText, shiftDay, shiftMonth, validDates } from './calendar'
import type { Dates, End } from './calendar'

type Props = {
  language: Language
  today: string
  labels: Dates
  initial?: Dates
  value?: Dates
  onChange: (range: Dates) => void
  arrivalRef?: React.Ref<HTMLButtonElement>
  departureRef?: React.Ref<HTMLButtonElement>
}

const ends: End[] = ['checkIn', 'checkOut']
const arrows: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

export function StayDates({ language, today, labels, initial, value, onChange, arrivalRef, departureRef }: Props) {
  const [selected, setSelected] = useState(initial && validDates(initial, today) ? initial : emptyDates)
  const dates = value ?? selected
  const [editing, setEditing] = useState<End>()
  const [fields, setFields] = useState(emptyDates)
  const draft = { checkIn: parseDateText(fields.checkIn), checkOut: parseDateText(fields.checkOut) }
  const [month, setMonth] = useState(shiftMonth(today))
  const [cursor, setCursor] = useState(today)
  const [preview, setPreview] = useState('')
  const arrival = useRef<HTMLInputElement>(null)
  const departure = useRef<HTMLInputElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const restoreDay = useRef(false)
  const id = useId()
  const ru = language === 'ru'
  const locale = ru ? 'ru-RU' : 'en-GB'
  const formatter = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...opts, timeZone: 'UTC' })
  const dayFormat = formatter({ day: 'numeric', month: 'short' })
  const monthFormat = formatter({ year: 'numeric', month: 'long' })
  const full = formatter({ dateStyle: 'full' })
  const format = (day: string) => day ? dayFormat.format(new Date(day)).replace('.', '') + ' ' + day.slice(0, 4) : (ru ? 'Выбрать' : 'Select')
  const weekdays = ru ? ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'] : ['Mo','Tu','We','Th','Fr','Sa','Su']
  const first = shiftMonth(today)
  const canApply = validDates(draft, today)
  const finish = draft.checkIn && preview > draft.checkIn ? preview : canApply ? draft.checkOut : ''
  const nights = duration(draft, ru)
  const placeholder = ru ? 'ДД.ММ.ГГГГ' : 'DD.MM.YYYY'
  const invalid = (end: End) => fields[end] && !draft[end] && (fields[end].length >= 10 || editing !== end)
  const past = draft.checkIn && draft.checkIn < today
  const reversed = draft.checkIn && draft.checkOut && draft.checkIn >= draft.checkOut
  const error = invalid('checkIn') || invalid('checkOut') ? (ru ? 'Проверьте дату' : 'Check the date')
    : past ? (ru ? 'Заезд в прошлом' : 'Arrival in the past')
      : reversed ? (ru ? 'Выезд должен быть позже заезда' : 'Check-out must follow check-in') : ''

  useEffect(() => {
    if (!editing) return
    const node = modal.current
    if (!node.open) node.showModal()
    if (restoreDay.current) {
      node.querySelector<HTMLButtonElement>('[data-day="' + cursor + '"]')?.focus({ preventScroll: true })
      restoreDay.current = false
    }
  }, [editing, cursor, month])

  function focusDate(end: End) {
    const day = draft[end] || draft.checkIn || today
    setEditing(end)
    if (day >= today) {
      setMonth(shiftMonth(day))
      setCursor(day)
    }
    setPreview('')
  }

  function typeDate(end: End, input: HTMLInputElement) {
    const raw = input.value
    const appending = input.selectionStart === raw.length && raw.length > fields[end].length
    const text = (appending && /[0-9]$/.test(raw)) || /^\d{8}$/.test(raw) ? maskDate(raw) : raw
    const day = parseDateText(text)
    setFields({ ...fields, [end]: text })
    setPreview('')
    if (day >= today) {
      setCursor(day)
      setMonth(shiftMonth(day))
    }
  }

  function confirmInput(event: React.KeyboardEvent, end: End) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (end === 'checkIn' && draft.checkIn >= today) departure.current?.focus()
    else if (canApply) commit(draft)
  }

  function setRange(range: Dates) {
    setFields({ checkIn: dateText(range.checkIn), checkOut: dateText(range.checkOut) })
  }

  function open(end: End, trigger: HTMLButtonElement) {
    opener.current = trigger
    const range = validDates(dates, today) ? dates : emptyDates
    const active = end === 'checkOut' && !range.checkIn ? 'checkIn' : end
    const day = range[active] || today
    setRange(range)
    setEditing(active)
    setMonth(shiftMonth(day))
    setCursor(day)
    setPreview('')
    restoreDay.current = true
  }

  function close() {
    modal.current?.close()
    setEditing(undefined)
    opener.current?.focus({ preventScroll: true })
  }

  function commit(range: Dates) {
    setSelected(range)
    onChange(range)
    close()
  }

  function pick(day: string) {
    const end = draft.checkIn >= today && !fields.checkOut ? 'checkOut' : editing
    const range = chooseDate(draft, past ? 'checkIn' : end, day, today)
    setRange(range)
    setCursor(day)
    setPreview('')
    setEditing(range.checkOut ? 'checkIn' : 'checkOut')
  }

  function navigate(amount: number) {
    const next = shiftMonth(month, amount)
    if (next < first) return
    setMonth(next)
    setCursor(next < today ? today : next)
    setPreview('')
  }

  function key(event: React.KeyboardEvent, day: string) {
    if (/^[0-9]$/.test(event.key) && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault()
      const input = editing === 'checkIn' ? arrival : departure
      input.current?.focus()
      setFields({ ...fields, [editing]: event.key })
      return
    }
    let next: string
    if (arrows[event.key]) next = shiftDay(day, arrows[event.key])
    else if (event.key === 'PageDown' || event.key === 'PageUp') {
      const target = shiftMonth(day, event.key === 'PageDown' ? 1 : -1)
      const days = monthGrid(target).days
      next = days[Math.min(Number(day.slice(-2)), days.length) - 1]
    } else return
    event.preventDefault()
    if (next < today) return
    if (shiftMonth(next) !== month) setMonth(shiftMonth(next))
    restoreDay.current = true
    setCursor(next)
    setPreview(editing === 'checkOut' ? next : '')
  }

  function renderMonth(start: string) {
    const grid = monthGrid(start)
    const name = monthFormat.format(new Date(start)).replace(' г.', '')
    return <div key={start} className="aura-month" role="group" aria-label={name}>
      <strong className="aura-month-title">{name}</strong>
      <div className="aura-days" onPointerLeave={() => setPreview('')}>
        {weekdays.map(d => <span aria-hidden="true" key={d}>{d}</span>)}
        {grid.days.map((day, i) => {
          const edge = day === draft.checkIn || (canApply && day === draft.checkOut)
          const inRange = draft.checkIn && finish && day >= draft.checkIn && day <= finish
          return <button key={day} type="button" data-day={day} data-weekday={(grid.offset + i) % 7} disabled={day < today}
            tabIndex={cursor === day ? 0 : -1} aria-label={full.format(new Date(day))}
            data-highlight={day === draft.checkIn || day === finish} aria-pressed={edge} aria-current={day === today ? 'date' : undefined}
            data-range={inRange ? day === draft.checkIn ? 'start' : day === finish ? 'end' : 'mid' : undefined}
            style={!i ? { gridColumnStart: grid.offset + 1 } : undefined}
            onKeyDown={e => key(e, day)} onClick={() => pick(day)}
            onPointerEnter={e => { if (editing === 'checkOut' && e.pointerType === 'mouse') setPreview(day) }}>
            <span>{i + 1}</span>
          </button>
        })}
      </div>
    </div>
  }

  return <>
    {ends.map(end => <label key={end} className="aura-date-field">
      <span>{labels[end]}</span>
      <button type="button" ref={end === 'checkIn' ? arrivalRef : departureRef}
        className="aura-date-display" aria-haspopup="dialog" aria-controls={id} data-empty={!dates[end]}
        aria-label={labels[end] + ', ' + format(dates[end])} onClick={e => open(end, e.currentTarget)}>
        <LuCalendarDays aria-hidden="true" /><span>{format(dates[end])}</span>
      </button>
      <input type="hidden" name={end} value={dates[end]} />
    </label>)}
    <dialog ref={modal} id={id} className="aura-calendar" aria-labelledby={id + '-title'}
      onCancel={e => { e.preventDefault(); close() }}
      onClick={e => { if (e.target === e.currentTarget) close() }}>
      {editing && <div className="aura-calendar-panel">
        <div className="aura-calendar-heading">
          <h2 id={id + '-title'}>{ru ? 'Даты поездки' : 'Trip dates'}</h2>
          <button type="button" className="aura-cal-icon" aria-label={ru ? 'Закрыть' : 'Close'} onClick={close}><LuX /></button>
        </div>
        <div className="aura-range">
          {ends.map(end => <React.Fragment key={end}>
            {end === 'checkOut' && <LuArrowRight aria-hidden="true" />}
            <label data-active={editing === end}>
              <small>{labels[end]}</small>
              <input ref={end === 'checkOut' ? departure : arrival} type="text" inputMode="numeric"
                placeholder={placeholder} autoComplete="off" maxLength={10} value={fields[end]}
                aria-invalid={Boolean(invalid(end) || (end === 'checkIn' ? past : reversed))}
                aria-describedby={id + '-status'} disabled={end === 'checkOut' && (!draft.checkIn || !!past)}
                enterKeyHint={end === 'checkIn' ? 'next' : 'done'}
                onFocus={e => { focusDate(end); e.currentTarget.select() }}
                onChange={e => typeDate(end, e.currentTarget)} onKeyDown={e => confirmInput(e, end)} />
            </label>
          </React.Fragment>)}
        </div>
        <div className="aura-months">
          <button className="aura-cal-icon" type="button" aria-label={ru ? 'Предыдущий месяц' : 'Previous month'}
            disabled={month <= first} onClick={() => navigate(-1)}><LuChevronLeft /></button>
          {renderMonth(month)}
          <button className="aura-cal-icon" type="button" aria-label={ru ? 'Следующий месяц' : 'Next month'}
            onClick={() => navigate(1)}><LuChevronRight /></button>
        </div>
        <div className="aura-calendar-foot">
          <span role="status" id={id + '-status'}>{!error && <LuMoon aria-hidden="true" />}{error || nights || (draft.checkIn
            ? ru ? 'Выберите выезд' : 'Choose check-out'
            : ru ? 'Выберите заезд' : 'Choose check-in')}</span>
          {!value && <button className="aura-calendar-clear" type="button" onClick={() => commit(emptyDates)}>{ru ? 'Сбросить' : 'Clear'}</button>}
          <button className="aura-calendar-apply" type="button" disabled={!canApply} onClick={() => commit(draft)}>{ru ? 'Готово' : 'Done'}</button>
        </div>
      </div>}
    </dialog>
  </>
}
