import { getConfigValue, getFeatures, getNavigationValue } from '@brojs/cli'
import { policyFor } from '../../../stubs/api/platform/feature-policy'
import pkg from '../../../package.json'

const standAppName = 'she-wolves'
const projectRoute = getNavigationValue(`${pkg.name}.main`)
const standRoute = getNavigationValue(`${standAppName}.main`)
export const onStand = !!standRoute && (!projectRoute || location.pathname === standRoute || location.pathname.startsWith(standRoute + '/'))
export const appName = onStand ? standAppName : pkg.name
export const baseUrl = (onStand ? standRoute : projectRoute || `/${pkg.name}`).replace(/\/+$/, '')

export function getAuraConfig(key: string) {
  return getConfigValue(`${appName}.${key}`)?.trim() || getConfigValue(`${pkg.name}.${key}`)?.trim()
}

export function getAuraFeatures(): Record<string, { value?: string, on?: boolean }> {
  return getFeatures(appName) ?? {}
}

export function getAuraPolicy() {
  return policyFor(getAuraFeatures(), {
    birthdayBonusAmount: getAuraConfig('birthdayBonusAmount'),
    birthdayDaysBefore: getAuraConfig('birthdayDaysBefore'),
    birthdayDaysAfter: getAuraConfig('birthdayDaysAfter'),
  }, true)
}

export const initialFeatures = getAuraPolicy()
