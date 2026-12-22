import assert from 'node:assert/strict'
import { parseStand } from '../stubs/api/platform/stand-policy.js'

const stand = new URL(process.env.AURA_STAND || 'https://ift-1.brojs.ru/she-wolves')
const live = process.argv.includes('--ai')

async function check() {
  const page = await fetch(stand, { signal: AbortSignal.timeout(25000) })
  assert.ok(page.ok, 'BroJS HTTP ' + page.status)
  const html = await page.text()
  // Read only literal values, never evaluate scripts from the stage.
  const read = key => {
    const prefix = JSON.stringify(key).replaceAll('.', '\\.')
    const match = html.match(new RegExp(prefix + '\\s*:\\s*("(?:[^"\\\\]|\\\\.)*")'))
    return match && JSON.parse(match[1])
  }
  assert.equal(read('she-wolves.main'), stand.pathname, 'Проверьте навигацию she-wolves.main в BroJS')
  const configured = read('she-wolves.api') || read('aurahotels.api')
  assert.ok(configured, 'В BroJS отсутствует she-wolves.api. Укажите адрес опубликованного API.')
  const base = new URL(configured.replace(/\/+$/, '') + '/', stand)
  assert.ok(base.protocol === 'https:' || base.hostname === 'localhost', 'Для API нужен HTTPS')
  async function json(path, body) {
    const response = await fetch(new URL(path, base), {
      headers: { Origin: stand.origin, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      signal: AbortSignal.timeout(100000), redirect: 'error',
      method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
    })
    if (base.origin !== stand.origin) {
      assert.equal(response.headers.get('access-control-allow-origin'), stand.origin, 'Проверьте AURA_WEB_ORIGIN')
      assert.equal(response.headers.get('access-control-allow-credentials'), 'true')
    }
    assert.match(response.headers.get('content-type') || '', /application\/json/, path + ' вернул не JSON. Проверьте прокси.')
    const result = await response.json()
    assert.ok(response.ok, path + ' HTTP ' + response.status + ' ' + (result?.error || ''))
    console.log('OK', path)
    return result
  }
  const health = await json('health')
  assert.equal(health.status, 'ok')
  assert.deepEqual((await json('features')).policy, health.policy, 'Обновите API и проверьте настройки BroJS')
  if (base.hostname.endsWith('.onrender.com')) {
    assert.equal(health.database, 'postgres')
    assert.equal(health.policySource, 'brojs', 'API не получил текущую конфигурацию BroJS')
    assert.deepEqual(health.policy, parseStand(html), 'Параметры API и стенда отличаются. Проверьте кэш через 30 секунд.')
    console.log('OK BroJS policy')
  }
  assert.equal(await json('accounts/session'), null)
  assert.equal((await json('admin/session')).signedIn, false)
  const first = await json('hotels/search?limit=2')
  assert.equal(first.items.length, 2)
  assert.ok(first.nextCursor && first.items.every(h => h.matchingRoomId && !h.rooms && !h.gallery))
  const next = await json('hotels/search?limit=2&cursor=' + encodeURIComponent(first.nextCursor))
  assert.ok(next.items.every(h => !first.items.some(old => old.id === h.id)))
  assert.ok(health.aiConfigured, 'Нет серверного ключа GigaChat')
  if (!live) return console.log('Ключ задан. Для запроса к модели запустите npm run check:stand -- --ai')
  assert.notEqual(health.policy?.aiagent, false, 'Фича aiagent выключена')
  const answer = await json('assistant', { message: 'Отель в Париже со спа до 160 000 рублей за ночь', language: 'ru' })
  assert.equal(answer.mode, 'gigachat')
  assert.ok(answer.hotelIds.includes('ritz-paris'), 'Модель не подобрала Ritz Paris')
  console.log('GigaChat вернул отель из каталога')
}
check().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
