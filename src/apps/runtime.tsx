import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { BrowserRouter, useLocation } from 'react-router-dom'
import { ChakraProvider } from '@chakra-ui/react'
import { Provider } from 'react-redux'
import { getHistory } from '@brojs/cli'
import { FeatureProvider } from '../__data__/features'
import { store } from '../__data__/store'
import { Dashboard, type Pages } from '../dashboard'

// The shared build owns all routes. A separately hosted entry hands other paths back to FireApp.
function Handoff() {
  const { pathname, search, hash } = useLocation()
  React.useEffect(() => {
    const target = pathname + search + hash
    const history = getHistory?.()
    if (history && history.location.pathname !== pathname) history.replace(target)
  }, [pathname, search, hash])
  return <p role="status">Aura Hotels…</p>
}

export function application(pages: Partial<Pages>) {
  const routes = { HomePage: Handoff, CatalogPage: Handoff, HotelPage: Handoff, ...pages }
  function Application() {
    return (
      <BrowserRouter>
        <ChakraProvider>
          <Provider store={store}>
            <FeatureProvider><Dashboard pages={routes} /></FeatureProvider>
          </Provider>
        </ChakraProvider>
      </BrowserRouter>
    )
  }
  return Application
}

let root: Root | undefined
export function mount(Component: React.ComponentType, element = document.getElementById('app')) {
  if (!element) throw new Error('Aura Hotels requires a mount element')
  root?.unmount()
  root = createRoot(element)
  root.render(<Component />)
}

export function unmount() {
  root?.unmount()
  root = undefined
}
