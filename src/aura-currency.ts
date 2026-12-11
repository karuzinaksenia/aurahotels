import { createContext, useContext } from 'react'
import type { Currency } from './aura-money'

export const CurrencyContext = createContext<Currency>('RUB')
export const useCurrency = () => useContext(CurrencyContext)
