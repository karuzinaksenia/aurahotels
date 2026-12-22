import { getAuraConfig } from '../app/config/brojs'
import { URLs } from '../app/config/urls'

export const base = URLs.baseUrl
export const catalogUrl = base + '/hotels'
export const profileUrl = base + '/profile'
export const loginUrl = base + '/login'
export const adminUrl = base + '/admin'
export const supportUrl = base + '/support'
export const faqUrl = supportUrl + '/faq'
export const registerUrl = base + '/register'
export const hotelBase = getAuraConfig('hotelBase') || catalogUrl
export const hotelUrl = (id: string) => hotelBase + '/' + id
export const hotelRoute = hotelUrl(':id')
