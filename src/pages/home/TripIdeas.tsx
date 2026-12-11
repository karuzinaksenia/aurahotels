import React from 'react'
import { Link } from 'react-router-dom'

import type { Credit, Language } from '../../aura-catalog'
import christmas from '../../assets/trips/christmas.jpg'
import sakura from '../../assets/trips/sakura.jpg'
import carnival from '../../assets/trips/carnival.jpg'
import cappadocia from '../../assets/trips/cappadocia.jpg'
import oktoberfest from '../../assets/trips/oktoberfest.jpg'
import aurora from '../../assets/trips/aurora.jpg'
import baikal from '../../assets/trips/baikal.jpg'
import altai from '../../assets/trips/altai.jpg'

type TripIdea = {
  title: Record<Language, string>
  location: Record<Language, string>
  photo: string
  credit: Credit
  id: string
}

function commonsCredit(author: string, file: string, terms: 'by' | 'by-sa', version: string): Credit {
  return {
    author, url: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file),
    license: `CC ${terms.toUpperCase()} ${version}`,
    licenseUrl: `https://creativecommons.org/licenses/${terms}/${version}/`,
  }
}

export const tripIdeas: TripIdea[] = [
  {
    title: { ru: 'Рождество в Нью-Йорке', en: 'Christmas in New York' },
    location: { ru: 'США', en: 'United States' },
    photo: christmas, id: 'christmas',
    credit: commonsCredit('Praneeth Thalla', 'Rockefeller_Christmas_Tree.jpg', 'by-sa', '4.0'),
  },
  {
    title: { ru: 'Цветение сакуры', en: 'Cherry blossom season' },
    location: { ru: 'Япония', en: 'Japan' },
    photo: sakura, id: 'sakura',
    credit: commonsCredit('Manishprabhune', 'Chureito_Pagoda_and_Mount_Fuji.jpg', 'by-sa', '4.0'),
  },
  {
    title: { ru: 'Карнавал в Рио', en: 'Carnival in Rio' },
    location: { ru: 'Бразилия', en: 'Brazil' },
    photo: carnival, id: 'carnival',
    credit: commonsCredit('Brian Stacey', 'Carnival_Parade_in_Rio_-_Sambadrome_Monday_Night_17.jpg', 'by-sa', '4.0'),
  },
  {
    title: { ru: 'Воздушные шары в Каппадокии', en: 'Balloons over Cappadocia' },
    location: { ru: 'Турция', en: 'Türkiye' },
    photo: cappadocia, id: 'cappadocia',
    credit: commonsCredit('A. Levent Tuncay', 'Cappadocia_balloons.jpg', 'by-sa', '4.0'),
  },
  {
    title: { ru: 'Октоберфест', en: 'Oktoberfest' },
    location: { ru: 'Германия', en: 'Germany' },
    photo: oktoberfest, id: 'oktoberfest',
    credit: commonsCredit('Tim Sheerman-Chase', 'Oktoberfest_Inside_Augustiner_Beer_Hall.jpg', 'by', '2.0'),
  },
  {
    title: { ru: 'Северное сияние', en: 'Northern lights' },
    location: { ru: 'Норвегия', en: 'Norway' },
    photo: aurora, id: 'aurora',
    credit: commonsCredit('Andi Gentsch', 'Aurora_Borealis_Tromsø_Norway.jpg', 'by-sa', '2.0'),
  },
  {
    title: { ru: 'Озеро Байкал', en: 'Lake Baikal' },
    location: { ru: 'Россия', en: 'Russia' },
    photo: baikal, id: 'baikal',
    credit: commonsCredit('Sergey Pesterev, Cart', 'Baikal_ice_on_sunset_-_edited.jpg', 'by-sa', '4.0'),
  },
  {
    title: { ru: 'Горы Алтая', en: 'Altai Mountains' },
    location: { ru: 'Россия', en: 'Russia' },
    photo: altai, id: 'altai',
    credit: commonsCredit('Arseniy333', 'Горное_озеро_на_Алтае.jpg', 'by', '4.0'),
  },
]

export function TripIdeas({ language, catalogUrl }: { language: Language, catalogUrl: string }) {
  return (
    <section className="aura-section" aria-labelledby="trip-ideas">
      <div className="aura-section-heading">
        <h2 id="trip-ideas">{language === 'ru' ? 'Где должен побывать каждый' : 'Places everyone should visit'}</h2>
      </div>
      <div className="aura-trip-grid">
        {tripIdeas.map(({ id, title, location, photo }) => (
          <article key={id} className="aura-trip-card">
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
