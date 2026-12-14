type Scope = 'admin' | 'accounts'

// Cross-site cookies can be blocked even for successful sign-ins. Keep the
// fallback in this closure only, outside Redux, URLs and browser storage.
export function createSessionFetch(base: URL, transport: typeof fetch = fetch) {
  const prefix = base.pathname.replace(/\/+$/, '') + '/'
  const tokens = new Map<Scope, string>()

  const request: typeof fetch = async (input, init) => {
    const original = new Request(input, init)
    const url = new URL(original.url)
    if (url.origin !== base.origin || url.origin === window.location.origin || url.protocol !== 'https:'
      || !url.pathname.startsWith(prefix)) return transport(original)

    const [scope, action] = url.pathname.slice(prefix.length).split('/')
    if (scope !== 'admin' && scope !== 'accounts') return transport(original)
    const signingIn = original.method === 'POST' && (action === 'login' || action === 'register')
    const headers = new Headers(original.headers)
    const token = tokens.get(scope)
    if (token) headers.set('Authorization', 'Bearer ' + token)
    if (signingIn) headers.set('X-Aura-Session', 'tab-if-blocked')
    const response = await transport(new Request(original, { headers, redirect: 'error' }))
    if (response.ok && signingIn) {
      const issued = response.headers.get('X-Aura-Session')
      if (issued && /^[a-f0-9]{64}$/.test(issued)) tokens.set(scope, issued)
      else tokens.delete(scope)
      // fetchBaseQuery clones responses into its metadata.
      if (issued) {
        const safe = new Headers(response.headers)
        safe.delete('X-Aura-Session')
        return new Response(response.body, { status: response.status, headers: safe })
      }
    } else if (tokens.get(scope) === token && (response.status === 401 || (action === 'logout' && response.ok))) {
      tokens.delete(scope)
    }
    return response
  }
  return { fetch: request, inTab: (scope: Scope) => tokens.has(scope) }
}
