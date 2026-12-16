import test from 'node:test'
import assert from 'node:assert/strict'
import { sceneAt, selectQuality } from '../src/pages/home/heroPlayback.ts'

test('the five scenes follow video time and wrap at the end of the dissolve', () => {
  assert.deepEqual([0, 4.99, 5, 10, 15, 20, 24.99, 25].map(t => sceneAt(t, 5)), [0, 0, 1, 2, 3, 4, 4, 0])
})

test('phone screens use the narrow crop, larger displays use the full composition', () => {
  assert.equal(selectQuality(390), 'mobile')
  assert.equal(selectQuality(680), 'mobile')
  assert.equal(selectQuality(681), 'wide')
  assert.equal(selectQuality(3840), 'wide')
})

test('both video exports and five posters exist and are nonempty', async () => {
  const { stat } = await import('node:fs/promises')
  const files = ['aura-tour.mp4', 'aura-mobile.mp4', ...[0, 1, 2, 3, 4].map(n => 'scene-' + n + '.jpg')]
  for (const file of files) {
    const asset = new URL('../src/assets/premium/' + file, import.meta.url)
    assert.ok((await stat(asset)).size > 0, file)
  }
})
