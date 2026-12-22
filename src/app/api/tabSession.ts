// Store only a non-exportable wrapping key in IndexedDB. Nothing there alone
// can log a user in. Each tab keeps its own authenticated ciphertext.
async function browserKey(): Promise<CryptoKey> {
  const candidate = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  return new Promise((resolve, reject) => {
    const open = window.indexedDB.open('aura-tab-keys', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('keys')
    open.onerror = open.onblocked = () => reject(new Error('Storage unavailable'))
    open.onsuccess = () => {
      const db = open.result
      try {
        // Serialize the first use across tabs so they cannot overwrite each other's key.
        const tx = db.transaction('keys', 'readwrite')
        const keys = tx.objectStore('keys')
        const get = keys.get('v1')
        get.onsuccess = () => {
          if (!get.result) keys.add(candidate, 'v1')
        }
        tx.oncomplete = () => resolve(get.result ?? candidate)
        tx.onabort = () => reject(new Error('Key unavailable'))
      } catch (error) {
        reject(error)
      } finally {
        db.close()
      }
    }
  })
}

export type Scope = 'admin' | 'accounts' | 'support'

export function tabSession(base: URL, getKey = browserKey) {
  const name = (scope: Scope) => 'aura:tab:v1:' + base.origin + base.pathname + ':' + scope
  const encode = (text: string) => new TextEncoder().encode(text)
  const clear = (scope: Scope) => {
    try { window.sessionStorage.removeItem(name(scope)) } catch { /* Storage is disabled. */ }
  }

  return {
    clear,
    async save(scope: Scope, token: string) {
      clear(scope)
      try {
        const iv = crypto.getRandomValues(new Uint8Array(12))
        const params = { name: 'AES-GCM', iv, additionalData: encode(name(scope)) }
        const data = await crypto.subtle.encrypt(params, await getKey(), encode(token))
        window.sessionStorage.setItem(name(scope), btoa(String.fromCharCode(...iv, ...new Uint8Array(data))))
        return true
      } catch {
        // Never fall back to storing a plaintext credential.
        return false
      }
    },
    async read(scope: Scope) {
      try {
        const value = window.sessionStorage.getItem(name(scope))
        if (!value) return
        const bytes = Uint8Array.from(atob(value), c => c.charCodeAt(0))
        const params = { name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: encode(name(scope)) }
        const data = await crypto.subtle.decrypt(params, await getKey(), bytes.slice(12))
        const token = new TextDecoder().decode(data)
        if (/^[a-f0-9]{64}$/.test(token)) return token
      } catch { /* Storage disabled, key removed or invalid ciphertext. */ }
      clear(scope)
    },
  }
}
