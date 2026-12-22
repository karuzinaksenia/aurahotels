import { getNavigation } from '@brojs/cli'

import pkg from '../../../package.json'
import { appName, baseUrl } from './brojs'

const navs = getNavigation()
const authPath = navs[`link.${appName}.auth`] ?? navs[`link.${pkg.name}.auth`]

export const URLs = {
  baseUrl,
  auth: {
    url: baseUrl + (authPath ?? ''),
    isOn: Boolean(authPath)
  },
}
