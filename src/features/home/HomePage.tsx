import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LuPause, LuPlay, LuArrowUpRight, LuChevronLeft, LuChevronRight } from 'react-icons/lu'
import { useHotelCardsQuery } from '../catalog/api'
import type { HotelCard } from '../catalog/filters/filters'
import type { Language, Text } from '../../shared/hotel/catalog'
import { useCurrency } from '../../shared/currency/currency'
import { formatMoney } from '../../shared/currency/money'
import { FavoriteHeart } from '../favorites/FavoriteHeart'
import { catalogUrl, hotelUrl } from '../../shared/routes'
import { StaySearch } from '../../shared/search/StaySearch'
import mountains from '../../assets/trips/altai.jpg'
import { useHomeMotion } from './hero/useHomeMotion'
import { Continents } from './continents/Continents'
import { TripIdeas } from './trips/TripIdeas'
import { sceneAt, secondsPerSlide, selectQuality } from './hero/heroPlayback'
import wide from '../../assets/premium/aura-tour.mp4'
import mobile from '../../assets/premium/aura-mobile.mp4'
import villa from '../../assets/premium/scene-0.jpg'
import island from '../../assets/premium/scene-1.jpg'
import sunset from '../../assets/premium/scene-2.jpg'
import plaza from '../../assets/premium/scene-3.jpg'
import city from '../../assets/premium/scene-4.jpg'

const featuredIds = ['the-plaza', 'ritz-paris', 'ritz-london', 'fullerton-bay']

const slides = [villa, island, sunset, plaza, city]
const sources = { mobile, wide }

function Carousel({ language, labels }: { language: Language, labels: Text }) {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [quality] = useState(() => selectQuality(window.innerWidth))
  const [failed, setFailed] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const touchStart = useRef<number | null>(null)
  const ru = language === 'ru'
  const split = ru ? labels.headline.indexOf(' ') : labels.headline.lastIndexOf(' ')
  function select(index: number) {
    setActive(index)
    if (video.current) video.current.currentTime = index * secondsPerSlide
  }
  function move(direction: number) {
    select((active + direction + slides.length) % slides.length)
  }
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setPaused(preference.matches)
    preference.addEventListener('change', onChange)
    return () => preference.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const element = video.current
    if (failed && !paused) {
      const timer = window.setInterval(() => setActive(index => (index + 1) % slides.length), secondsPerSlide * 1000)
      return () => window.clearInterval(timer)
    }
    if (!element) return
    if (paused) element.pause()
    else element.play().catch(error => {
      if (video.current !== element) return
      if (error.name === 'NotAllowedError') setPaused(true)
      else if (error.name !== 'AbortError') setFailed(true)
    })
  }, [paused, failed])

  return (
    <section
      className="aura-hero"
      aria-label={labels.tour}
      aria-roledescription={language === 'ru' ? 'карусель' : 'carousel'}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') move(-1)
        if (event.key === 'ArrowRight') move(1)
      }}
      onTouchStart={event => { touchStart.current = event.changedTouches[0].clientX }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return
        const distance = event.changedTouches[0].clientX - touchStart.current
        if (Math.abs(distance) > 50) move(distance > 0 ? -1 : 1)
        touchStart.current = null
      }}
    >
      <div className="aura-hero-media" aria-hidden="true">
        {failed ? <img src={slides[active]} alt="" /> :
          <video ref={video} src={sources[quality]} poster={villa} muted playsInline loop
            autoPlay={!paused} preload={paused ? 'metadata' : 'auto'}
            onError={() => setFailed(true)} onTimeUpdate={event => {
              setActive(sceneAt(event.currentTarget.currentTime, slides.length))
            }} />}
      </div>
      <div className="aura-hero-content">
        <h1>
          <span><span>{labels.headline.slice(0, split)}</span></span>{' '}
          <span><span>{labels.headline.slice(split + 1)}</span></span>
        </h1>
        <p>{labels.intro}</p>
      </div>
      <div className="aura-slide-controls">
        <button type="button" className="aura-slide-arrow" onClick={() => setPaused(!paused)}
          aria-label={paused ? (ru ? 'Воспроизвести' : 'Play') : (ru ? 'Пауза' : 'Pause')}>
          {paused ? <LuPlay /> : <LuPause />}
        </button>
        <button type="button" className="aura-slide-arrow" aria-label={labels.previous} onClick={() => move(-1)}><LuChevronLeft /></button>
        <div className="aura-dots">
          {slides.map((photo, index) => (
            <button type="button" key={photo} aria-label={`${labels.slide} ${index + 1}`} aria-pressed={index === active} onClick={() => select(index)} />
          ))}
        </div>
        <button type="button" className="aura-slide-arrow" aria-label={labels.next} onClick={() => move(1)}><LuChevronRight /></button>
      </div>
    </section>
  )
}

function Scenery({ language }: { language: Language }) {
  const ru = language === 'ru'
  return (
    <section className="aura-scenery" lang={language} aria-labelledby="aura-inspiration">
      <h2 id="aura-inspiration">
        <span>{ru ? 'Закат' : 'Sunset'} <img src={sunset} alt="" /> {ru ? 'у моря' : 'by the sea'}</span>{' '}
        <span>{ru ? 'или рассвет' : 'or sunrise'} <img src={mountains} alt="" /> {ru ? 'в горах?' : 'in the mountains?'}</span>
      </h2>
      <Link to={catalogUrl}>{ru ? 'Выбрать направление' : 'Explore destinations'}<LuArrowUpRight aria-hidden="true" /></Link>
    </section>
  )
}

function FeaturedHotels({ language, labels, featuredHotels }: { language: Language, labels: Text, featuredHotels: HotelCard[] }) {
  const currency = useCurrency()
  const [active, setActive] = useState(0)
  const start = useRef<number | null>(null)
  const item = featuredHotels[active]
  if (!item) return null
  const ru = language === 'ru'

  function move(direction: number) {
    setActive(index => (index + direction + featuredHotels.length) % featuredHotels.length)
  }

  return (
    <section className="aura-section" aria-labelledby="featured-hotels"
      aria-roledescription={ru ? 'карусель' : 'carousel'} onKeyDown={event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        move(event.key === 'ArrowLeft' ? -1 : 1)
      }}>
      <div className="aura-section-heading">
        <h2 id="featured-hotels">{ru ? 'Популярные отели' : 'Popular hotels'}</h2>
        <Link className="aura-quiet-button" to={catalogUrl}>{ru ? 'Весь каталог' : 'All hotels'}</Link>
      </div>
      <article className="aura-featured-story" data-reveal="">
        <div className="aura-featured-media">
          <Link to={hotelUrl(item.id)} className="aura-card-photo aura-featured-photo" data-hotel={item.id}
            aria-label={item.name} onTouchStart={event => { start.current = event.changedTouches[0].clientX }}
            onTouchEnd={event => {
              if (start.current === null) return
              const distance = event.changedTouches[0].clientX - start.current
              start.current = null
              if (Math.abs(distance) > 50) move(distance > 0 ? -1 : 1)
            }} onTouchCancel={() => { start.current = null }}>
            <img key={item.id} src={item.photo} alt="" />
            {item.illustrative && <span>{labels.illustrative}</span>}
          </Link>
          <FavoriteHeart hotel={item} language={language} />
        </div>
        <div className="aura-featured-info">
          <div className="aura-featured-copy" aria-live="polite">
            {featuredHotels.map((hotel, index) => (
              <div key={hotel.id} aria-hidden={index !== active}>
                <p className="aura-featured-location">{language === 'ru' ? hotel.cityRu : hotel.cityEn} <span aria-label={`${hotel.stars} ★`}>{'★'.repeat(hotel.stars)}</span></p>
                <h3>{hotel.name}</h3>
                <p className="aura-muted">{hotel.description[language]}</p>
                <dl className="aura-hotel-facts">
                  {hotel.distance !== undefined && <div><dt>{ru ? 'До центра' : 'City centre'}</dt><dd>{hotel.distance.toLocaleString(language)} {ru ? 'км' : 'km'}</dd></div>}
                  <div><dt>{ru ? 'Максимум гостей' : 'Max guests'}</dt><dd>{hotel.maxGuests}</dd></div>
                  <div><dt>{ru ? 'Цена за ночь' : 'Price per night'}</dt><dd>{formatMoney(hotel.price, language, currency)}</dd></div>
                </dl>
              </div>
            ))}
          </div>
          <Link className="aura-button" to={hotelUrl(item.id)}>{labels.details}<LuArrowUpRight aria-hidden="true" /></Link>
          <div className="aura-featured-controls">
            <button type="button" className="aura-quiet-button" aria-label={ru ? 'Предыдущий отель' : 'Previous hotel'} onClick={() => move(-1)}><LuChevronLeft aria-hidden="true" /></button>
            <div className="aura-featured-indicators">
              {featuredHotels.map(({ id, name }, index) => (
                <button key={id} type="button" aria-label={name} aria-pressed={index === active} onClick={() => setActive(index)} />
              ))}
            </div>
            <button type="button" className="aura-quiet-button" aria-label={ru ? 'Следующий отель' : 'Next hotel'} onClick={() => move(1)}><LuChevronRight aria-hidden="true" /></button>
          </div>
        </div>
      </article>
    </section>
  )
}

export function HomePage({ language, labels }: { language: Language, labels: Text }) {
  const { data: featuredHotels = [] } = useHotelCardsQuery(featuredIds)
  const root = useHomeMotion(featuredHotels.length > 0)
  // Keep the intro off after focus leaves the destination field, including between pointerdown and click.
  const [interacted, setInteracted] = useState(false)
  const stopIntro = () => setInteracted(true)
  return (
    <div className="aura-home" ref={root}>
      <div className="aura-welcome" data-interacted={interacted}
        onFocusCapture={stopIntro} onPointerDownCapture={stopIntro}>
        <Carousel language={language} labels={labels} />
        <StaySearch language={language} labels={labels} home />
      </div>
      <Scenery language={language} />
      <FeaturedHotels featuredHotels={featuredHotels} language={language} labels={labels} />
      <Continents language={language} labels={labels} />
      <TripIdeas language={language} catalogUrl={catalogUrl} />
    </div>
  )
}
