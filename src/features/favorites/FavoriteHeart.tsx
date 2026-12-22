import React, { createContext, useContext } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LuHeart } from 'react-icons/lu'
import type { Hotel, Language } from '../../shared/hotel/catalog'
import { accountCopy } from '../profile/accountCopy'
import { loginUrl } from '../../shared/routes'

export const FavoritesContext = createContext<{ ids: string[], toggle: (id: string) => void } | null>(null)

export function FavoriteHeart({ hotel, language }: { hotel: Pick<Hotel, 'id' | 'name'>, language: Language }) {
  const favorites = useContext(FavoritesContext)
  const { pathname, search, hash } = useLocation()
  const text = accountCopy[language]
  const label = `${text.saveHotel} · ${hotel.name}`
  const icon = <LuHeart aria-hidden="true" />

  if (!favorites) {
    const signIn = `${text.loginToSave} · ${hotel.name}`
    return <Link className="aura-favorite-heart" aria-label={signIn} title={signIn}
      to={{ pathname: loginUrl, search: new URLSearchParams({ next: pathname + search + hash }).toString() }}>{icon}</Link>
  }

  const saved = favorites.ids.includes(hotel.id)
  return <button type="button" className="aura-favorite-heart" aria-label={label} aria-pressed={saved}
    title={saved ? text.removeHotel : text.saveHotel} onClick={() => favorites.toggle(hotel.id)}>{icon}</button>
}
