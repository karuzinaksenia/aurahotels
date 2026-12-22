import { hotelUrl } from '../../shared/routes'
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdminReviewsQuery, useReplyReviewMutation } from '../reviews/api'
import { useAdminSupportQuery, useCloseSupportMutation, useReplySupportMutation } from '../support/api'
import type { Ticket } from '../support/api'
import type { Language } from '../../shared/hotel/catalog'
import { ChatMessages } from '../support/SupportPage'

const copy = {
  ru: {
    emptySupport: 'Обращений к администраторам пока нет.', unanswered: 'Ждёт ответа', human: 'В работе', closed: 'Закрыто',
    close: 'Закрыть обращение', ticket: 'Обращение', reply: 'Ответ администратора', send: 'Отправить ответ',
    loading: 'Загружаем…', failed: 'Не удалось выполнить действие. Обнови список и попробуй ещё раз.',
    emptyReviews: 'Опубликованных отзывов пока нет.', hotelPage: 'Отзыв на странице отеля',
  },
  en: {
    emptySupport: 'No requests for administrators yet.', unanswered: 'Awaiting reply', human: 'In progress', closed: 'Closed',
    close: 'Close request', ticket: 'Request', reply: 'Administrator reply', send: 'Send reply',
    loading: 'Loading…', failed: 'Something went wrong. Refresh the list and try again.',
    emptyReviews: 'There are no published reviews yet.', hotelPage: 'Review on the hotel page',
  },
}

function ReplyForm({ language, onReply }: { language: Language, onReply: (text: string) => Promise<unknown> }) {
  const t = copy[language]
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!text.trim() || saving) return
    setSaving(true)
    setError(false)
    try {
      await onReply(text.trim())
      setText('')
    } catch {
      setError(true)
    } finally {
      setSaving(false)
    }
  }

  return <form className="aura-account-form" onSubmit={submit}>
    <label>{t.reply}<textarea required maxLength={1000} rows={3} value={text} readOnly={saving} onChange={event => setText(event.target.value)} /></label>
    {error && <p role="alert">{t.failed}</p>}
    <button className="aura-button" type="submit" disabled={saving}>{t.send}</button>
  </form>
}

function SupportTicket({ ticket, language }: { ticket: Ticket, language: Language }) {
  const t = copy[language]
  const [reply] = useReplySupportMutation()
  const [close, closeState] = useCloseSupportMutation()
  const label = ticket.status === 'waiting' ? t.unanswered : ticket.status === 'closed' ? t.closed : t.human
  const time = new Intl.DateTimeFormat(language, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(ticket.updatedAt))
  return <details className="aura-inbox-item">
    <summary><strong>{t.ticket} · {ticket.id.slice(0, 8)}</strong><span>{label} · {time}</span></summary>
    <ChatMessages messages={ticket.messages} language={language} />
    {ticket.status !== 'closed' && <>
      <ReplyForm language={language} onReply={text => reply({ id: ticket.id, text }).unwrap()} />
      <button className="aura-quiet-button" type="button" disabled={closeState.isLoading} onClick={() => close(ticket.id)}>{t.close}</button>
      {closeState.isError && <p role="alert">{t.failed}</p>}
    </>}
  </details>
}

export function AdminSupport({ language }: { language: Language }) {
  const t = copy[language]
  const { data = [], isLoading, isError } = useAdminSupportQuery(undefined, { pollingInterval: 3000 })
  if (isLoading || isError || !data.length) return <p role={isError ? 'alert' : 'status'}>{isError ? t.failed : isLoading ? t.loading : t.emptySupport}</p>
  const rank = { waiting: 0, human: 1, closed: 2, ai: 3 }
  const queue = [...data].sort((a, b) => rank[a.status] - rank[b.status])
  return <div className="aura-inbox-list">{queue.map(ticket => <SupportTicket key={ticket.id} ticket={ticket} language={language} />)}</div>
}

export function AdminReviews({ language }: { language: Language }) {
  const t = copy[language]
  const { data = [], isLoading, isError } = useAdminReviewsQuery(undefined, { pollingInterval: 5000 })
  const [reply] = useReplyReviewMutation()
  if (isLoading || isError || !data.length) return <p role={isError ? 'alert' : 'status'}>{isError ? t.failed : isLoading ? t.loading : t.emptyReviews}</p>
  return <div className="aura-inbox-list">{data.map(review => (
    <article key={review.hotelId + ':' + review.id} className="aura-inbox-item">
      <h2>{review.hotelName}</h2>
      <div className="aura-review-meta">
        <strong>{review.rating}</strong>
        <Link to={hotelUrl(review.hotelId) + '#reviews'}>{t.hotelPage}</Link>
      </div>
      <p>{review.message}</p>
      {review.reply ? <div className="aura-review-reply"><strong>{t.reply}</strong><p>{review.reply.text}</p></div> : (
        <ReplyForm language={language} onReply={text => reply({ hotelId: review.hotelId, id: review.id, text }).unwrap()} />
      )}
    </article>
  ))}</div>
}
