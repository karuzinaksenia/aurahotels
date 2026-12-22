import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { LuCheck, LuChevronDown } from 'react-icons/lu'

type Choice = { value: string, label: string, icon?: React.ReactNode }
type Props = {
  label: string
  options: Choice[]
  name?: string
  value?: string
  defaultValue?: string
  required?: boolean
  validationMessage?: string
  onChange?: (value: string) => void
}

export function ChoiceField({ label, options, name, value, defaultValue, onChange, required, validationMessage }: Props) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const search = useRef({ text: '', time: 0 })
  const [local, setLocal] = useState(defaultValue ?? options[0]?.value)
  const [invalid, setInvalid] = useState(false)
  const [active, setActive] = useState<number | null>(null)
  const selected = Math.max(0, options.findIndex(item => item.value === (value ?? local)))
  const current = options[selected]
  const open = active !== null

  useEffect(() => {
    const form = button.current?.form
    if (!name || !form) return
    const reset = () => { setLocal(defaultValue ?? options[0]?.value); setActive(null); setInvalid(false) }
    form.addEventListener('reset', reset)
    return () => form.removeEventListener('reset', reset)
  }, [name, defaultValue, options])

  // Place the list outside the catalogue's newspaper columns, inside the active theme.
  useLayoutEffect(() => {
    if (!open) return
    const trigger = button.current
    const menu = list.current
    const position = () => {
      const rect = trigger.getBoundingClientRect()
      const below = window.innerHeight - rect.bottom - 14
      const above = rect.top - 14
      if (!rect.width || rect.bottom < 0 || rect.top > window.innerHeight) return setActive(null)
      const width = Math.min(Math.max(rect.width, 230), window.innerWidth - 16)
      menu.style.width = width + 'px'
      const up = below < Math.min(320, menu.scrollHeight + 2) && above > below
      menu.style.maxHeight = Math.min(320, up ? above : below) + 'px'
      menu.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)) + 'px'
      menu.style.top = (up ? rect.top - menu.offsetHeight - 6 : rect.bottom + 6) + 'px'
    }
    const outside = (e: Event) => {
      if (!trigger.contains(e.target as Node) && !menu.contains(e.target as Node)) setActive(null)
    }
    position()
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside)
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
    }
  }, [open])

  useLayoutEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  function choose(index: number) {
    const item = options[index]
    if (!item) return
    setInvalid(false)
    setLocal(item.value)
    onChange?.(item.value)
    setActive(null)
    button.current?.focus({ preventScroll: true })
  }

  function keyDown(e: React.KeyboardEvent) {
    if (e.key === 'Tab') { setActive(null); return }
    if (e.key === 'Escape' && open) setActive(null)
    else if (e.key === 'ArrowDown') setActive(open ? Math.min(options.length - 1, active + 1) : selected)
    else if (e.key === 'ArrowUp') setActive(open ? Math.max(0, active - 1) : selected)
    else if (e.key === 'Home') setActive(0)
    else if (e.key === 'End') setActive(options.length - 1)
    else if ((e.key === 'Enter' || e.key === ' ') && open) choose(active)
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now()
      const prefix = now - search.current.time < 700 ? search.current.text : ''
      const text = prefix + e.key.toLowerCase()
      search.current = { text, time: now }
      const index = options.findIndex(o => o.label.toLowerCase().startsWith(text))
      if (index >= 0) setActive(index)
    } else return
    e.preventDefault()
  }

  return <div className="aura-choice">
    <label htmlFor={id}>{label}{required && <span aria-hidden="true"> *</span>}</label>
    {name && (required
      ? <select hidden name={name} required onInvalid={event => {
        event.preventDefault()
        setInvalid(true)
        button.current?.focus()
      }}>
        <option value={current?.value ?? ''}>{current?.label}</option>
      </select>
      : <input type="hidden" name={name} value={current?.value ?? ''} />)}
    <button ref={button} id={id} type="button" className="aura-choice-trigger" role="combobox" aria-expanded={open}
      aria-required={required} aria-invalid={invalid || undefined} aria-describedby={invalid ? id + '-error' : undefined}
      aria-haspopup="listbox" aria-controls={open ? id + '-list' : undefined} disabled={!current}
      aria-activedescendant={open ? id + '-' + active : undefined} onKeyDown={keyDown}
      onClick={() => setActive(open ? null : selected)}>
      {current?.icon}<span>{current?.label}</span><LuChevronDown aria-hidden="true" />
    </button>
    {invalid && <small id={id + '-error'} role="alert">{validationMessage}</small>}
    {open && createPortal(
      <div className="aura-choice-list" ref={list} role="listbox" id={id + '-list'} aria-label={label}>
        {options.map((item, i) => <div key={item.value} id={id + '-' + i} role="option"
          aria-selected={i === selected} data-active={active === i}
          onMouseDown={e => e.preventDefault()} onClick={() => choose(i)}>
          {item.icon}<span>{item.label}</span>{i === selected && <LuCheck aria-hidden="true" />}
        </div>)}
      </div>, button.current.closest('.aura') ?? document.body)}
  </div>
}
