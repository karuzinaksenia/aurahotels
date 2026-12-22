import { type Scope, tabSession } from './tabSession'

// Cookies remain the default. Restore the cross-site fallback only for the
// matching API and role, and always let the server confirm the session.
export function createSessionFetch(base: URL, transport: typeof fetch = fetch, storage = tabSession(base)) {
  const prefix = base.pathname.replace(/\/+$/, '') + '/'
  const tokens = new Map<Scope, string>()
  const memoryOnly = new Set<Scope>()
  const restored = new Map<Scope, Promise<void>>()

  function restore(scope: Scope) {
    if (!restored.has(scope)) {
      restored.set(scope, storage.read(scope).then(token => {
        if (token) tokens.set(scope, token)
      }))
    }
    return restored.get(scope)
  }

  function clear(scope: Scope) {
    storage.clear(scope)
    tokens.delete(scope)
    memoryOnly.delete(scope)
  }

  const request: typeof fetch = async (input, init) => {
    const original = new Request(input, init)
    const url = new URL(original.url)
    if (url.origin !== base.origin || url.origin === window.location.origin || url.protocol !== 'https:'
      || !url.pathname.startsWith(prefix)) return transport(original)

    const [scope, action] = url.pathname.slice(prefix.length).split('/')
    if (scope !== 'admin' && scope !== 'accounts' && scope !== 'support') return transport(original)
    const support = scope === 'support'
    const signingIn = !support && original.method === 'POST' && (action === 'login' || action === 'register')
    const headers = new Headers(original.headers)
    await restore(scope)
    const token = tokens.get(scope)
    if (token) headers.set('Authorization', (support ? 'Support ' : 'Bearer ') + token)
    // An anonymous chat has no login request. Bootstrap its tab on the first read.
    const startChat = support && !token && !action && original.method === 'GET'
    if (startChat) headers.set('X-Aura-Session', 'support-if-blocked')
    if (signingIn) headers.set('X-Aura-Session', 'tab-if-blocked')
    const response = await transport(new Request(original, { headers, redirect: 'error' }))
    if (response.ok && (signingIn || startChat)) {
      const issued = response.headers.get('X-Aura-Session')
      if (signingIn) clear(scope)
      if (issued && /^[a-f0-9]{64}$/.test(issued)) {
        tokens.set(scope, issued)
        if (!await storage.save(scope, issued)) memoryOnly.add(scope)
      }
      // fetchBaseQuery clones responses into its metadata.
      if (issued) {
        const safe = new Headers(response.headers)
        safe.delete('X-Aura-Session')
        return new Response(response.body, { status: response.status, headers: safe })
      }
    } else if (token) {
      const invalid = response.status === 401 || (action === 'logout' && response.ok)
      if (invalid && tokens.get(scope) === token) clear(scope)
      if (action === 'session' && response.ok) {
        const current = await response.clone().json()
        const signedOut = scope === 'admin' ? current?.signedIn === false : current === null
        if (signedOut && tokens.get(scope) === token) clear(scope)
      }
    }
    return response
  }
  return { fetch: request, memoryOnly: (scope: Scope) => memoryOnly.has(scope) }
}
