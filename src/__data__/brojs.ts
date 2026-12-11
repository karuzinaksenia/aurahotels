import { getConfigValue, getFeatures, getNavigationValue } from '@brojs/cli'
import pkg from '../../package.json'

const standAppName = 'she-wolves'
const projectRoute = getNavigationValue(`${pkg.name}.main`)
const standRoute = getNavigationValue(`${standAppName}.main`)
export const appName = projectRoute || !standRoute ? pkg.name : standAppName
export const baseUrl = projectRoute || standRoute || `/${pkg.name}`

export function getAuraConfig(key: string) {
  return getConfigValue(`${appName}.${key}`) ?? getConfigValue(`${pkg.name}.${key}`)
}

export function getAuraFeatures() {
  return { ...getFeatures(pkg.name), ...getFeatures(appName) }
}
