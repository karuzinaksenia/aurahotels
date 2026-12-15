import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LuPause, LuPlay, LuArrowUpRight, LuChevronLeft, LuChevronRight } from 'react-icons/lu'
import { hotels } from '../../aura-catalog'
import type { Language, Text } from '../../aura-catalog'
import { useCurrency } from '../../aura-currency'
import { formatMoney } from '../../aura-money'
import { FavoriteHeart } from '../../shared/FavoriteHeart'
import { catalogUrl, hotelUrl } from '../../shared/routes'
import { StaySearch } from '../../shared/search/StaySearch'
import { TripIdeas } from './TripIdeas'
import { sceneAt, secondsPerSlide, selectQuality } from './heroPlayback'
import hd from '../../assets/premium/aura-tour.mp4'
import mobile from '../../assets/premium/aura-mobile.mp4'
import uhd from '../../assets/premium/aura-uhd.mp4.00'
import resort from '../../assets/premium/scene-0.jpg'
import coast from '../../assets/premium/scene-1.jpg'
import pool from '../../assets/premium/scene-2.jpg'
import city from '../../assets/premium/scene-3.jpg'
import hotel from '../../assets/premium/scene-4.jpg'

const featuredHotels = ['the-plaza', 'ritz-paris', 'ritz-london', 'fullerton-bay']
  .flatMap(id => hotels.filter(hotel => hotel.id === id))

const slides = [resort, coast, pool, city, hotel]
const sources = { mobile, hd, uhd }

function initialQuality() {
  const { connection } = navigator as Navigator & { connection?: Parameters<typeof selectQuality>[2] }
  return selectQuality(window.innerWidth, window.devicePixelRatio, connection)
}

function Carousel({ language, labels }: { language: Language, labels: Text }) {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [quality, setQuality] = useState(initialQuality)
  const [failed, setFailed] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const touchStart = useRef<number | null>(null)
  const ru = language === 'ru'
  function downgrade() {
    if (quality === 'uhd') setQuality('hd')
    else setFailed(true)
  }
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
      else if (error.name !== 'AbortError') downgrade()
    })
  }, [paused, failed, quality])

  useEffect(() => {
    const element = video.current
    if (!element || paused || quality !== 'uhd') return
    // Slow or unsupported UHD must not leave the hero stuck on its poster.
    let timer: number
    const clear = () => window.clearTimeout(timer)
    const wait = () => {
      clear()
      timer = window.setTimeout(() => setQuality('hd'), 5000)
    }
    element.addEventListener('waiting', wait)
    element.addEventListener('playing', clear)
    if (element.readyState < 3) wait()
    return () => {
      clear()
      element.removeEventListener('waiting', wait)
      element.removeEventListener('playing', clear)
    }
  }, [paused, quality])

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
          <video key={quality} ref={video} src={sources[quality]} poster={resort} muted playsInline loop
            autoPlay={!paused} preload={paused ? 'metadata' : 'auto'}
            onError={downgrade} onTimeUpdate={event => {
              setActive(sceneAt(event.currentTarget.currentTime, slides.length))
            }} />}
      </div>
      <div className="aura-hero-content">
        <h1>{labels.headline}</h1>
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

function FeaturedHotels({ language, labels }: { language: Language, labels: Text }) {
  const currency = useCurrency()
  const [active, setActive] = useState(0)
  const start = useRef<number | null>(null)
  const item = featuredHotels[active]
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
      <article className="aura-featured-story">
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
                <p className="aura-featured-rate"><strong>{formatMoney(hotel.price, language, currency)}</strong> <span className="aura-muted">{labels.perNight}</span></p>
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
  return (
    <>
      <Carousel language={language} labels={labels} />
      <StaySearch language={language} labels={labels} home />
      <FeaturedHotels language={language} labels={labels} />
      <TripIdeas language={language} catalogUrl={catalogUrl} />
    </>
  )
}
