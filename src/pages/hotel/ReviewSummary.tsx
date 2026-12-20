import React, { useId, useState } from 'react'
import { LuChevronUp, LuSparkles } from 'react-icons/lu'
import { useSummarizeReviewsMutation } from '../../__data__/api'
import { useFeatures } from '../../__data__/features'
import type { Language } from '../../aura-catalog'

function sources(n: number, ru: boolean) {
  if (!ru) return n + (n === 1 ? ' guest review' : ' guest reviews')
  const form = new Intl.PluralRules('ru').select(n)
  return n + ' ' + (form === 'one' ? 'отзыв' : form === 'few' ? 'отзыва' : 'отзывов')
}

type Props = { hotelId: string, count: number, language: Language, title: string }

export function ReviewSummary({ hotelId, count, language, title }: Props) {
  const features = useFeatures()
  const [summarize, { data, isLoading, isError }] = useSummarizeReviewsMutation()
  const [open, setOpen] = useState(false)
  const id = useId()
  const ru = language === 'ru'

  function toggle() {
    if (!open && count && !data && !isLoading) void summarize({ hotelId, language })
    setOpen(!open)
  }

  return <>
    <div className="aura-review-heading">
      <h2 id="aura-reviews-heading">{title}</h2>
      {features.aiagent && <button className="aura-digest-toggle" type="button" aria-expanded={open} aria-controls={id} onClick={toggle}>
        <LuSparkles aria-hidden="true" />
        {open ? (ru ? 'Свернуть' : 'Hide summary') : (ru ? 'Кратко с ИИ' : 'AI summary')}
        {open && <LuChevronUp aria-hidden="true" />}
      </button>}
    </div>
    <div id={id} hidden={!open || !features.aiagent} className="aura-digest" aria-live="polite">
      {features.aiagent && open && <>
        {!count && <p>{ru ? 'Сводка появится после первого опубликованного отзыва.' : 'A summary will be available after the first published review.'}</p>}
        {isLoading && <p role="status">{ru ? 'GigaChat читает отзывы…' : 'GigaChat is reading the reviews…'}</p>}
        {isError && <>
          <p>{ru ? 'Не удалось составить сводку. Отзывы доступны ниже.' : 'Could not summarize the reviews. You can read them below.'}</p>
          <button type="button" className="aura-quiet-button" onClick={() => summarize({ hotelId, language })}>
            {ru ? 'Повторить' : 'Try again'}
          </button>
        </>}
        {data && <>
          <div className="aura-digest-source"><LuSparkles aria-hidden="true" />GigaChat · {sources(data.count, ru)}</div>
          {data.highlights && <div><h3>{ru ? 'Что понравилось' : 'What guests liked'}</h3><p>{data.highlights}</p></div>}
          {data.considerations && <div><h3>{ru ? 'Что учесть' : 'Things to consider'}</h3><p>{data.considerations}</p></div>}
          {!data.highlights && !data.considerations && <p>{ru ? 'В отзывах пока мало подробностей для сводки.' : 'There is too little detail to summarize yet.'}</p>}
          <small>{ru ? 'ИИ может ошибаться. Сами отзывы — ниже.' : 'AI can make mistakes. Read the original reviews below.'}</small>
        </>}
      </>}
    </div>
  </>
}
