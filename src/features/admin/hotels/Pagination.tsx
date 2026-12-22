import React, { useState } from 'react'
import type { Language } from '../../../shared/hotel/catalog'

export function usePages() {
  const [history,setHistory] = useState<string[]>([])
  return {
    cursor: history.at(-1), number: history.length + 1,
    reset: () => setHistory([]),
    back: () => setHistory(h => h.slice(0,-1)),
    next: (cursor: string) => setHistory(h => [...h,cursor]),
  }
}
export function Pagination({ pages, cursor, language, disabled }: {
  pages: ReturnType<typeof usePages>, cursor?: string | null, language: Language, disabled?: boolean
}) {
  if (!cursor && !pages.cursor) return null
  const ru = language === 'ru'
  return <nav className="aura-admin-controls aura-pages" aria-label={ru ? 'Страницы' : 'Pages'}>
    <button className="aura-quiet-button" type="button" disabled={!pages.cursor || disabled} onClick={pages.back}>
      {ru ? 'Назад' : 'Previous'}</button>
    <span aria-live="polite">{ru ? 'Стр.' : 'Page'} {pages.number}</span>
    <button className="aura-quiet-button" type="button" disabled={!cursor || disabled} onClick={() => pages.next(cursor)}>
      {ru ? 'Далее' : 'Next'}</button>
  </nav>
}
export function LoadState({ language, error, retry }: { language: Language, error: boolean, retry: () => void }) {
  const ru = language === 'ru'
  return error ? <button className="aura-quiet-button" type="button" onClick={retry}>
    {ru ? 'Ошибка загрузки. Повторить' : 'Could not load. Retry'}</button>
    : <p role="status">{ru ? 'Загрузка…' : 'Loading…'}</p>
}
