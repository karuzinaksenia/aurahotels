import React, { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LuArrowLeft, LuArrowRight, LuArrowUpRight, LuGlobe } from 'react-icons/lu'
import { useHotelCardsQuery } from '../../catalog/api'
import type { Language, Text } from '../../../shared/hotel/catalog'
import { useCurrency } from '../../../shared/currency/currency'
import { formatMoney } from '../../../shared/currency/money'
import { catalogUrl, hotelUrl } from '../../../shared/routes'
import { continents, wrapContinent } from './continents'
import europe from '../../../assets/continents/europe.jpg'
import asia from '../../../assets/continents/asia.jpg'
import northAmerica from '../../../assets/continents/north-america.jpg'
import southAmerica from '../../../assets/continents/south-america.jpg'
import africa from '../../../assets/continents/africa.jpg'
import australia from '../../../assets/continents/australia.jpg'
import oceania from '../../../assets/continents/oceania.jpg'


const covers: Record<typeof continents[number]['id'], string> = {
  europe, asia, 'north-america': northAmerica, 'south-america': southAmerica, africa, australia, oceania,
}

export function Continents({ language, labels }: { language: Language, labels: Text }) {
  const ru = language === 'ru'
  const currency = useCurrency()
  const touch = useRef<{ x: number, y: number } | null>(null)
  const [active, setActive] = useState(0)
  const current = continents[active]
  const { data: hotels = [] } = useHotelCardsQuery(continents.flatMap(c => c.hotelIds))
  const byId = new Map(hotels.map(hotel => [hotel.id, hotel]))
  const number = (index: number) => String(index).padStart(2, '0')
  const move = (step: number) => setActive(index => wrapContinent(index + step))
  const previous = continents[wrapContinent(active - 1)]
  const next = continents[wrapContinent(active + 1)]
  return (
    <section className="aura-world" aria-label={ru ? 'Отели по континентам' : 'Hotels by continent'}
      aria-roledescription={ru ? 'карусель' : 'carousel'} data-reveal=""
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault()
          move(event.key === 'ArrowRight' ? 1 : -1)
        }
      }}
      onTouchStart={event => {
        const { clientX, clientY } = event.touches[0]
        touch.current = event.touches.length === 1 ? { x: clientX, y: clientY } : null
      }}
      onTouchCancel={() => { touch.current = null }}
      onTouchEnd={event => {
        if (!touch.current) return
        const dx = event.changedTouches[0].clientX - touch.current.x
        const dy = event.changedTouches[0].clientY - touch.current.y
        if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.4)) move(dx < 0 ? 1 : -1)
        touch.current = null
      }}>
      <div className="aura-world-scenes" aria-hidden="true">
        {continents.map(({ id }) => <img key={id} src={covers[id]} alt="" loading="lazy"
          className={id === current.id ? 'is-current' : ''} />)}
      </div>
      <div className="aura-world-preload" aria-hidden="true">
        {[...previous.hotelIds, ...next.hotelIds].map(id => (
          <img key={id} src={byId.get(id)?.photo} alt="" width="1" height="1" loading="lazy" fetchPriority="low" />
        ))}
      </div>
      <div className="aura-world-inner">
        <button type="button" className="aura-world-neighbor" onClick={() => move(-1)}>
          {previous.title[language]}
        </button>
        <div className="aura-world-stage">
          <div className="aura-world-copy">
            <div className="aura-world-label"><LuGlobe aria-hidden="true" />{ru ? 'Континенты' : 'Continents'}</div>
            <div aria-live="polite" aria-atomic="true">
              <h2 key={current.id}>{current.title[language]}</h2>
            </div>
            <p key={current.id + '-story'}>{current.story[language]}</p>
            <Link to={{ pathname: catalogUrl, search: '?trip=' + current.id, hash: '#catalogue' }}>
              {ru ? 'Смотреть подборку' : 'View collection'}<LuArrowRight aria-hidden="true" />
            </Link>
          </div>
          <div className="aura-world-hotels">
            {current.hotelIds.map((id, index) => {
              const hotel = byId.get(id)
              if (!hotel) return null
              return (
                <Link key={index} data-hotel={id} to={hotelUrl(id)} className="aura-world-hotel">
                  <div key={id} className="aura-world-face">
                    <img src={hotel.photo} alt="" />
                    <LuArrowUpRight aria-hidden="true" />
                    <div>
                      <span>{ru ? hotel.cityRu : hotel.cityEn}</span>
                      <h3>{hotel.name}</h3>
                      <p>{ru ? 'от' : 'from'} {formatMoney(hotel.price, language, currency)} {labels.perNight}</p>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
        <div className="aura-world-footer">
          <button type="button" className="aura-world-neighbor" onClick={() => move(1)}>
            {next.title[language]}
          </button>
          <div className="aura-world-controls">
            <button type="button" aria-label={ru ? 'Предыдущий континент' : 'Previous continent'} onClick={() => move(-1)}>
              <LuArrowLeft />
            </button>
            <button type="button" aria-label={ru ? 'Следующий континент' : 'Next continent'} onClick={() => move(1)}>
              <LuArrowRight />
            </button>
            <div className="aura-world-pages">
              <span>{number(active + 1)}</span>
              {continents.map(({ id, title }, index) => (
                <button key={id} type="button" aria-label={title[language]} title={title[language]}
                  aria-pressed={index === active} onClick={() => setActive(index)} />
              ))}
              <span>{number(continents.length)}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
