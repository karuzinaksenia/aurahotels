import type { Language } from '../hotel/catalog'

// Fixed site rates in rubles per unit. Hotel prices and booking totals stay in RUB.
const rubPerUnit = {
  RUB: 1, EUR: 100, USD: 90,
}

export type Currency = keyof typeof rubPerUnit
export const currencies = Object.keys(rubPerUnit) as Currency[]

export function readCurrency(value: string | null): Currency {
  return value && Object.prototype.hasOwnProperty.call(rubPerUnit, value) ? value as Currency : 'RUB'
}

export function fromRub(value: number, currency: Currency) {
  const digits = currency === 'RUB' ? 0 : 2
  const precision = 10 ** digits
  return Math.round(value / rubPerUnit[currency] * precision) / precision
}

export function toRub(value: number, currency: Currency) {
  return Math.round(value * rubPerUnit[currency] * 100) / 100
}

export function formatMoney(value: number, language: Language, currency: Currency) {
  return new Intl.NumberFormat(language === 'ru' ? 'ru-RU' : 'en-GB', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: currency === 'RUB' ? 0 : 2,
  }).format(fromRub(value, currency))
}
