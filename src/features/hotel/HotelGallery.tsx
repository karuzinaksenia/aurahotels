import React, { useState } from 'react'
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu'
import type { Hotel, Language } from '../../shared/hotel/catalog'

const adagioGallery = 'https://www.adagio-city.com/gb/hotel-7216-aparthotel-adagio-vienna-city/index.shtml'

export function HotelGallery({ hotel, language }: { hotel: Hotel, language: Language }) {
  const [active, setActive] = useState(0)
  const gallery = [hotel.photo, ...(hotel.gallery ?? [])]
  const ru = language === 'ru'
  const photoLabel = (index: number) => `${ru ? 'Фото' : 'Photo'} ${index + 1} / ${gallery.length}`
  function move(direction: number) {
    setActive(index => (index + direction + gallery.length) % gallery.length)
  }

  return (
    <section className="aura-hotel-gallery" aria-label={ru ? 'Фотографии отеля' : 'Hotel photos'}
      onKeyDown={event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        move(event.key === 'ArrowLeft' ? -1 : 1)
      }}>
      <div className="aura-hotel-gallery-main">
        <img key={gallery[active]} className="aura-detail-photo" onLoad={({ currentTarget: image }) => { image.dataset.portrait = String(image.naturalHeight > image.naturalWidth) }}
          src={gallery[active]} alt={`${hotel.name} · ${photoLabel(active)}`} />
        {gallery.length > 1 && (
          <div className="aura-hotel-gallery-controls">
            <button type="button" className="aura-slide-arrow" aria-label={ru ? 'Предыдущее фото' : 'Previous photo'} onClick={() => move(-1)}><LuChevronLeft aria-hidden="true" /></button>
            <span aria-live="polite">{photoLabel(active)}</span>
            <button type="button" className="aura-slide-arrow" aria-label={ru ? 'Следующее фото' : 'Next photo'} onClick={() => move(1)}><LuChevronRight aria-hidden="true" /></button>
          </div>
        )}
      </div>
      {gallery.length > 1 && (
        <div className="aura-hotel-thumbnails">
          {gallery.map((photo, index) => (
            <button key={photo} type="button" aria-label={photoLabel(index)} aria-pressed={index === active} onClick={() => setActive(index)}><img src={photo} alt="" decoding="async" /></button>
          ))}
        </div>
      )}
      {hotel.id === 'adagio-vienna' && <a className="aura-quiet-button aura-official-gallery" href={adagioGallery}>{ru ? 'Больше фото на сайте отеля' : 'More photos on the hotel website'}</a>}
    </section>
  )
}
