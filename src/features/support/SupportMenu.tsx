import { useFeatures } from '../../app/config/features'
import React, { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LuArrowRight } from 'react-icons/lu'
import type { Language } from '../../shared/hotel/catalog'
import { supportCopy } from './supportCopy'

export function SupportMenu({ language, chatUrl, faqUrl }: { language: Language, chatUrl: string, faqUrl: string }) {
  const features = useFeatures()
  const t = supportCopy[language]
  const id = useId()
  const control = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !control.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [open])

  return (
    <div ref={control} className="aura-support-control" onKeyDown={event => {
      if (event.key !== 'Escape' || !open) return
      event.preventDefault()
      setOpen(false)
      trigger.current?.focus()
    }} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }}>
      <button ref={trigger} type="button" className="aura-support-trigger" aria-label={t.support}
        aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
        <span aria-hidden="true">?</span>
      </button>
      <div id={id} className="aura-support-menu" hidden={!open}>
        {features.chatAvailable ? <Link to={chatUrl} onClick={() => setOpen(false)}><small>{t.feedback}</small><span>{t.chat}</span><LuArrowRight aria-hidden="true" /></Link>
          : <span role="status">{t.unavailable}</span>}
        <Link to={faqUrl} onClick={() => setOpen(false)}><small>{t.knowledge}</small><span>{t.faq}</span><LuArrowRight aria-hidden="true" /></Link>
      </div>
    </div>
  )
}
