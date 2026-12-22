import React from 'react'
import type { Language } from '../shared/hotel/catalog'

export type CatalogToolProps = {
  aiEnabled: boolean, language: Language, search: string, hotelUrl: (id: string) => string
}

// Webpack discovers optional entries at build time. Tests and Node handlers never enter this context.
const entries = require.context('.', true, /^\.\/[^/]+\/catalog\.tsx$/)
const tools = entries.keys().sort().map(key => ({
  key, Tool: entries(key).default as React.ComponentType<CatalogToolProps>,
}))

export function CatalogTools(props: CatalogToolProps) {
  return <>{tools.map(({ key, Tool }) => <Tool key={key} {...props} />)}</>
}
