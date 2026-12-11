import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LuArrowUpRight, LuChevronLeft, LuChevronRight } from 'react-icons/lu'
import { hotels } from '../../aura-catalog'
import type { Language, Text } from '../../aura-catalog'
import { useCurrency } from '../../aura-currency'
import { formatMoney } from '../../aura-money'
import { FavoriteHeart } from '../../shared/FavoriteHeart'
import { catalogUrl, hotelUrl } from '../../shared/routes'
import { StaySearch } from '../../shared/search/StaySearch'
import { TripIdeas } from './TripIdeas'
import suite from '../../assets/premium/suite.jpg'
import suiteVideo from '../../assets/premium/suite-video.mp4'
import terracePoster from '../../assets/premium/terrace-poster.jpg'
import terraceVideo from '../../assets/premium/terrace-video.mp4'
import loungePoster from '../../assets/premium/lounge-poster.jpg'
import loungeVideo from '../../assets/premium/lounge-video.mp4'

const featuredHotels = ['the-plaza', 'ritz-paris', 'ritz-london', 'fullerton-bay']
  .flatMap(id => hotels.filter(hotel => hotel.id === id))

const slides = [
  { photo: suite, video: suiteVideo },
  { photo: terracePoster, video: terraceVideo },
  { photo: loungePoster, video: loungeVideo },
]
const videoLoadTimeout = 6000
const fallbackSlideDuration = 5000

function SlideMedia({ photo, video, reducedMotion, onNext }: {
  photo: string, video: string, reducedMotion: boolean, onNext: () => void,
}) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading')

  useEffect(() => {
    if (status === 'ready') return
    if (status === 'loading') {
      const timeout = window.setTimeout(() => setStatus('fallback'), videoLoadTimeout)
      return () => window.clearTimeout(timeout)
    }
    if (!reducedMotion) {
      const timeout = window.setTimeout(onNext, fallbackSlideDuration)
      return () => window.clearTimeout(timeout)
    }
  }, [status, reducedMotion, onNext])

  return (
    <div className="aura-hero-media" aria-hidden="true">
      {status === 'fallback' ? <img src={photo} alt="" /> : (
        <video src={video} muted autoPlay={!reducedMotion} playsInline preload="auto" data-ready={status === 'ready'}
          onLoadedData={reducedMotion ? () => setStatus('ready') : undefined}
          onPlaying={() => setStatus('ready')} onWaiting={() => setStatus('loading')}
          onError={() => setStatus('fallback')} onEnded={reducedMotion ? undefined : onNext} />
      )}
    </div>
  )
}

function Carousel({ language, labels }: { language: Language, labels: Text }) {
  const [active, setActive] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const touchStart = useRef<number | null>(null)
  const slide = slides[active]
  const move = useCallback((direction: number) => {
    setActive(index => (index + direction + slides.length) % slides.length)
  }, [])
  const next = useCallback(() => move(1), [move])

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReducedMotion(preference.matches)
    preference.addEventListener('change', onChange)
    return () => preference.removeEventListener('change', onChange)
  }, [])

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
      <SlideMedia key={slide.video + reducedMotion} {...slide} reducedMotion={reducedMotion} onNext={next} />
      <div className="aura-hero-content">
        <h1>{labels.headline}</h1>
        <p>{labels.intro}</p>
      </div>
      <div className="aura-slide-controls">
        <button type="button" className="aura-slide-arrow" aria-label={labels.previous} onClick={() => move(-1)}><LuChevronLeft /></button>
        <div className="aura-dots">
          {slides.map(({ photo }, index) => (
            <button type="button" key={photo} aria-label={`${labels.slide} ${index + 1}`} aria-pressed={index === active} onClick={() => setActive(index)} />
          ))}
        </div>
        <button type="button" className="aura-slide-arrow" aria-label={labels.next} onClick={next}><LuChevronRight /></button>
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
