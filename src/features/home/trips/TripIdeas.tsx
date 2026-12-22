import React from 'react'
import { Link } from 'react-router-dom'

import { continents } from '../continents/continents'
import tripHotelIds from './hotelIds.json'
import type { Language } from '../../../shared/hotel/catalog'
import christmas from '../../../assets/trips/christmas.jpg'
import sakura from '../../../assets/trips/sakura.jpg'
import carnival from '../../../assets/trips/carnival.jpg'
import cappadocia from '../../../assets/trips/cappadocia.jpg'
import oktoberfest from '../../../assets/trips/oktoberfest.jpg'
import aurora from '../../../assets/trips/aurora.jpg'
import baikal from '../../../assets/trips/baikal.jpg'
import altai from '../../../assets/trips/altai.jpg'

type TripIdea = {
  title: Record<Language, string>
  location: Record<Language, string>
  photo: string
  id: string
}

export const tripIdeas: TripIdea[] = [
  {
    title: { ru: 'Горы Алтая', en: 'Altai Mountains' },
    location: { ru: 'Россия', en: 'Russia' },
    photo: altai, id: 'altai',
  },
  {
    title: { ru: 'Цветение сакуры', en: 'Cherry blossom season' },
    location: { ru: 'Япония', en: 'Japan' },
    photo: sakura, id: 'sakura',
  },
  {
    title: { ru: 'Северное сияние', en: 'Northern lights' },
    location: { ru: 'Норвегия', en: 'Norway' },
    photo: aurora, id: 'aurora',
  },
  {
    title: { ru: 'Воздушные шары в Каппадокии', en: 'Balloons over Cappadocia' },
    location: { ru: 'Турция', en: 'Türkiye' },
    photo: cappadocia, id: 'cappadocia',
  },
  {
    title: { ru: 'Рождество в Нью-Йорке', en: 'Christmas in New York' },
    location: { ru: 'США', en: 'United States' },
    photo: christmas, id: 'christmas',
  },
  {
    title: { ru: 'Озеро Байкал', en: 'Lake Baikal' },
    location: { ru: 'Россия', en: 'Russia' },
    photo: baikal, id: 'baikal',
  },
  {
    title: { ru: 'Октоберфест', en: 'Oktoberfest' },
    location: { ru: 'Германия', en: 'Germany' },
    photo: oktoberfest, id: 'oktoberfest',
  },
  {
    title: { ru: 'Карнавал в Рио', en: 'Carnival in Rio' },
    location: { ru: 'Бразилия', en: 'Brazil' },
    photo: carnival, id: 'carnival',
  },
]

export function findCollection(id: string | null) {
  const idea = tripIdeas.find(item => item.id === id)
  if (idea) return { title: idea.title, hotelIds: (tripHotelIds as Record<string, string[]>)[idea.id] }
  return continents.find(item => item.id === id)
}

export function TripIdeas({ language, catalogUrl }: { language: Language, catalogUrl: string }) {
  return (
    <section className="aura-section" aria-labelledby="trip-ideas">
      <div className="aura-section-heading">
        <h2 id="trip-ideas">{language === 'ru' ? 'Где должен побывать каждый' : 'Places everyone should visit'}</h2>
      </div>
      <div className="aura-trip-grid">
        {tripIdeas.map(({ id, title, location, photo }) => (
          <article key={id} className="aura-trip-card" data-trip={id} data-reveal="">
            <Link to={{ pathname: catalogUrl, search: new URLSearchParams({ trip: id }).toString(), hash: '#catalogue' }}>
              <img src={photo} alt="" decoding="async" fetchPriority="low" />
              <div className="aura-trip-caption">
                <p>{location[language]}</p>
                <h3>{title[language]}</h3>
              </div>
            </Link>
          </article>
        ))}
      </div>
    </section>
  )
}
