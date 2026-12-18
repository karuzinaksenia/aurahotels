import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSummarizer } from '../stubs/api/review-summary.js'
import { blocked } from '../stubs/api/stand-policy.js'

const good = { hotelId: 'one', rating: 5, message: 'Отличный завтрак' }
const bad = { hotelId: 'one', rating: 3, message: 'Шумно' }
const result = { highlights: 'Вкусные завтраки.', considerations: 'В номере шумно.' }

test('AI reviews require both BroJS switches and do not disable ordinary reviews', () => {
  const path = '/hotels/one/reviews/summary'
  const policy = { aiagent: true, hotelReviews: true }
  assert.equal(blocked(path, 'POST', policy), false)
  assert.equal(blocked(path, 'POST', { ...policy, hotelReviews: false }), true)
  assert.equal(blocked(path, 'POST', { ...policy, aiagent: false }), true)
  assert.equal(blocked('/hotels/one/reviews', 'GET', { ...policy, aiagent: false }), false)
})

test('Only public comments and scores from this hotel are sent, with contacts stripped', async () => {
  let calls = 0
  const summarize = createSummarizer(async (entries, language) => {
    calls++
    assert.equal(language, 'ru')
    assert.deepEqual(entries, [good, { ...bad, message: 'Шумно […] […] […]' }].map(({ rating, message }) => ({ rating, message })))
    return result
  })
  const other = { ...bad, hotelId: 'two' }
  assert.equal((await summarize('one', 'ru', [other])).count, 0)
  assert.equal(calls, 0)
  const data = await summarize('one', 'ru', [other, { ...good, id: 'secret', images: ['image'], reply: { text: 'reply' } },
    { ...bad, message: 'Шумно user@example.com +7(111)000-00-00 https://example.com' }])
  assert.deepEqual(data, { ...result, count: 2 })
  assert.equal(calls, 1)
})

test('A summary includes every batch, including the oldest review', async () => {
  const seen = []
  const summarize = createSummarizer(async (items, language, isMerge) => {
    assert.ok(items.length <= 12)
    if (!isMerge) seen.push(...items.map(r => r.message))
    return result
  })
  const entries = Array.from({ length: 151 }, (_, i) => ({ ...good, message: 'Review ' + i }))
  const data = await summarize('one', 'en', entries)
  assert.equal(data.count, 151)
  assert.deepEqual(seen, entries.map(r => r.message))
})

test('Requests share work, failures retry, and changing language or reviews refreshes the summary', async () => {
  let calls = 0
  const summarize = createSummarizer(async () => {
    if (++calls === 1) throw Error('timeout')
    return result
  })
  const load = () => summarize('one', 'ru', [good])
  await assert.rejects(load())
  await Promise.all([load(), load()])
  await load()
  assert.equal(calls, 2)
  await summarize('one', 'en', [good])
  await summarize('one', 'ru', [good, bad])
  await summarize('one', 'ru', [{ ...good, message: 'Новое' }])
  assert.equal(calls, 5)
})

test('GigaChat tool arguments must have the expected shape, in the requested language', async t => {
  process.env.GIGA_AUTH = 'test-fixture'
  let valid = false
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (new URL(url).pathname.endsWith('/oauth')) return Response.json({ access_token: 'fixture', expires_at: Date.now() + 90000 })
    const body = JSON.parse(options.body)
    assert.match(body.messages[0].content, /Russian/)
    assert.equal(body.function_call.name, 'summarize_guest_reviews')
    return Response.json({ choices: [{ message: { function_call: {
      name: body.function_call.name, arguments: JSON.stringify(valid ? result : { considerations: 42 }),
    } } }] })
  })
  const summarize = createSummarizer()
  await assert.rejects(summarize('one', 'ru', [good, bad]))
  valid = true
  assert.deepEqual(await summarize('one', 'ru', [good, bad]), { count: 2, ...result })
})
