import { useFeatures } from '../../app/config/features'
import { supportCopy } from './supportCopy'
import React, { useEffect, useRef, useState } from 'react'
import { isDisabled } from '../../app/api/baseApi'
import { useAppDispatch } from '../../app/api/store'
import { supportApi, useHandoffSupportMutation, useSendSupportMutation, useSupportQuery } from './api'
import type { Ticket } from './api'
import type { Language } from '../../shared/hotel/catalog'

const copy = {
  ru: {
    title: 'Поддержка', intro: 'Сначала ответит GigaChat. Если нужен человек, попроси позвать администратора.',
    guest: 'Гость', ai: 'GigaChat', admin: 'Администратор', timeline: 'Сообщения',
    waiting: 'Обращение передано администратору. Ответ появится в этом чате.', human: 'В диалоге администратор.',
    closed: 'Обращение закрыто. Отправь сообщение, чтобы создать новое.',
    message: 'Сообщение', send: 'Отправить', sending: 'Ждём ответ…', handoff: 'Позвать администратора',
    loading: 'Загружаем чат…', failed: 'Не удалось выполнить действие. Попробуй ещё раз.', retry: 'Повторить загрузку',
  },
  en: {
    title: 'Support', intro: 'GigaChat answers first. If you need a person, ask for an administrator.',
    guest: 'Guest', ai: 'GigaChat', admin: 'Administrator', timeline: 'Messages',
    waiting: 'Your request was sent to an administrator. The reply will appear in this chat.', human: 'An administrator has joined the conversation.',
    closed: 'This request is closed. Send a message to start a new one.',
    message: 'Message', send: 'Send', sending: 'Waiting for a reply…', handoff: 'Ask for an administrator',
    loading: 'Loading chat…', failed: 'Something went wrong. Please try again.', retry: 'Retry loading',
  },
}

export function ChatMessages({ messages, language }: { messages: Ticket['messages'], language: Language }) {
  const list = useRef<HTMLDivElement>(null)
  const newest = messages[messages.length - 1]?.id
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [newest])
  return (
    <div ref={list} role="log" aria-label={copy[language].timeline} className="aura-chat-log">
      {messages.map(message => <div key={message.id} className="aura-chat-message" data-role={message.role}>
        <strong>{copy[language][message.role]}</strong><p>{message.text}</p>
      </div>)}
    </div>
  )
}

export function SupportPage({ language }: { language: Language }) {
  const { chatAvailable } = useFeatures()
  return chatAvailable ? <ActiveChat language={language} /> : <Unavailable language={language} />
}

function Unavailable({ language }: { language: Language }) {
  return <section className="aura-section aura-support-section">
    <div className="aura-account-panel">
      <h1>{copy[language].title}</h1>
      <p role="status">{supportCopy[language].unavailable}</p>
    </div>
  </section>
}

function ActiveChat({ language }: { language: Language }) {
  const t = copy[language]
  const dispatch = useAppDispatch()
  const [send, sendState] = useSendSupportMutation()
  const [handoff, handoffState] = useHandoffSupportMutation()
  const busy = sendState.isLoading || handoffState.isLoading
  const { data: ticket, isLoading, isError, error: loadError, refetch } = useSupportQuery(undefined, {
    pollingInterval: busy ? 0 : 3000, refetchOnMountOrArgChange: true,
  })
  // Both POSTs return the whole conversation. Show it without waiting for the next poll.
  function show(updated: Ticket) {
    dispatch(supportApi.util.updateQueryData('support', undefined, () => updated))
  }
  const [text, setText] = useState('')
  const [error, setError] = useState(false)
  const draftId = useRef<string>()
  const status = ticket?.status
  if ([loadError, sendState.error, handoffState.error].some(isDisabled)) return <Unavailable language={language} />

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!text.trim() || busy) return
    setError(false)
    try {
      draftId.current ??= crypto.randomUUID()
      show(await send({ id: draftId.current, text: text.trim(), language }).unwrap())
      setText('')
      draftId.current = undefined
    } catch {
      setError(true)
    }
  }

  async function requestHuman() {
    setError(false)
    try {
      show(await handoff().unwrap())
    } catch {
      setError(true)
    }
  }

  return (
    <section className="aura-section aura-support-section">
      <div className="aura-account-panel">
        <h1>{t.title}</h1>
        {(!status || status === 'ai') && <p>{t.intro}</p>}
        {isLoading && <p role="status">{t.loading}</p>}
        {isError && <p role="alert">{t.failed} <button type="button" className="aura-quiet-button" onClick={refetch}>{t.retry}</button></p>}
        {ticket?.messages.length > 0 && <ChatMessages messages={ticket.messages} language={language} />}
        {status && status !== 'ai' && <p role="status" className="aura-support-status">{t[status]}</p>}
        <form onSubmit={submit} className="aura-account-form">
          <label>{t.message}
            <textarea required maxLength={1000} rows={3} value={text} readOnly={sendState.isLoading} onChange={event => {
              setText(event.target.value)
              draftId.current = undefined
            }} />
          </label>
          {error && <p role="alert" className="aura-booking-error">{t.failed}</p>}
          <div className="aura-support-actions">
            <button type="submit" className="aura-button" disabled={isLoading || (isError && ticket === undefined) || busy}>
              {sendState.isLoading ? t.sending : t.send}
            </button>
            {(!status || status === 'ai') && <button type="button" className="aura-quiet-button" disabled={isLoading || (isError && ticket === undefined) || busy} onClick={requestHuman}>{t.handoff}</button>}
          </div>
        </form>
      </div>
    </section>
  )
}
