import React from 'react'
import type { Language } from '../../../shared/hotel/catalog'
import { statusLabels } from '../../booking/bookingData'
import { useAnalyticsQuery, useOccupancyQuery } from '../api'
import { Pagination, usePages, LoadState } from './Pagination'

export function Analytics({ language }: { language: Language }) {
  const ru = language === 'ru'
  const pages = usePages()
  const summary = useAnalyticsQuery(undefined,{ pollingInterval: 60000 })
  const usage = useOccupancyQuery({ cursor: pages.cursor },{ pollingInterval: 60000 })
  const { currentData: data } = summary
  const { currentData: night } = usage
  if (!data) return <LoadState language={language} error={summary.isError} retry={summary.refetch} />
  const metrics = [
    [ru ? 'Всего бронирований' : 'All bookings', Object.values(data.counts).reduce((a,b) => a+b,0)],
    [ru ? 'Аккаунты гостей' : 'Guest accounts', data.guests],
    ...Object.entries(statusLabels).map(([key, label]) => [label[language], data.counts[key as keyof typeof statusLabels]]),
  ]
  return <>
    <dl className="aura-metrics">{metrics.map(([label, count]) => <div key={label}>
      <dt>{label}</dt><dd>{count}</dd>
    </div>)}</dl>
    <section className="aura-admin-report">
      <h2>{ru ? 'Популярные отели' : 'Top hotels'}</h2>
      <p className="aura-muted">{ru ? 'Топ-5 по числу бронирований за всё время, без отмен.' : 'Top 5 by all-time bookings, excluding cancellations.'}</p>
      {data.popular.length ? <ol className="aura-admin-ranking">{data.popular.map((h,i) =>
        <li key={h.id}><span aria-hidden="true">{i+1}</span><strong>{h.name}</strong><b>{h.count}</b></li>)}</ol>
        : <p>{ru ? 'Пока нет бронирований' : 'No bookings yet'}</p>}
    </section>
    <section className="aura-admin-report">
      <h2>{ru ? 'Брони на эту ночь' : 'Tonight’s reservations'}</h2>
      {night ? <>
        <p className="aura-muted"><time dateTime={night.date}>{new Date(night.date).toLocaleDateString(ru ? 'ru' : 'en', {
          timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric',
        })}</time> · {ru ? 'Занято / всего номеров' : 'Reserved / total rooms'}</p>
        <ul className="aura-occupancy">{night.items.map(h =>
          <li key={h.id}><span>{h.name}</span><progress aria-label={h.name} value={h.occupied} max={h.total} />
            <span>{h.occupied} / {h.total} · {Math.round(100*h.occupied/h.total)}%</span></li>)}</ul>
        {!night.items.length && <p>{ru ? 'Нет отелей' : 'No hotels'}</p>}
      </> : <LoadState language={language} error={usage.isError} retry={usage.refetch} />}
      <Pagination language={language} pages={pages} cursor={night?.nextCursor} disabled={usage.isFetching} />
    </section>
  </>
}
