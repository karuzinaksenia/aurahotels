import test from 'node:test'
import assert from 'node:assert/strict'
import { sceneAt, selectQuality } from '../src/pages/home/heroPlayback.ts'

test('the five scenes follow video time and wrap at the end of the dissolve', () => {
  assert.deepEqual([0, 4.99, 5, 10, 15, 20, 24.99, 25].map(t => sceneAt(t, 5)), [0, 0, 1, 2, 3, 4, 4, 0])
})

test('phones and ordinary screens avoid the 4K download', () => {
  assert.equal(selectQuality(390, 3), 'mobile')
  assert.equal(selectQuality(1024, 3), 'hd')
  assert.equal(selectQuality(1920, 1), 'hd')
  assert.equal(selectQuality(1440, 2), 'uhd')
  assert.equal(selectQuality(3840, 1), 'uhd')
})

test('network hints override high display density', () => {
  for (const connection of [{saveData:true}, {effectiveType:'3g'}, {downlink:4}]) {
    assert.equal(selectQuality(1440, 2, connection), 'hd')
  }
})
