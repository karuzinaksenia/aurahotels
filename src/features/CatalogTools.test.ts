/** @jest-environment node */
import { readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@jest/globals'

test('each optional module ships its own UI and server tests', () => {
  const root = join(process.cwd(), 'src/features')
  const missing: string[] = []
  for (const dir of readdirSync(root, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue
    for (const [entry, spec] of [['catalog.tsx', 'catalog.test.tsx'], ['server.cjs', 'server.test.mjs']]) {
      if (existsSync(join(root, dir.name, entry)) && !existsSync(join(root, dir.name, spec))) {
        missing.push(dir.name + '/' + spec)
      }
    }
  }
  expect(missing).toEqual([])
})
