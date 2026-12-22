import { expect, jest, test } from '@jest/globals'
import { mount, unmount } from './runtime'

test('FireApp gets one registered page from each split entry, and three from the common entry', async () => {
  const runtime = await import('./runtime')
  const register = jest.spyOn(runtime, 'application')
  const expectations = [
    [await import('./home'), ['HomePage']],
    [await import('./catalog'), ['CatalogPage']],
    [await import('./hotel'), ['HotelPage']],
    [await import('../../index'), ['HomePage', 'CatalogPage', 'HotelPage']],
  ] as const
  expect(register).toHaveBeenCalledTimes(4)
  expectations.forEach(([entry, names], i) => {
    expect(entry.mount).toBe(mount)
    expect(entry.unmount).toBe(unmount)
    expect(entry.default).toBe(register.mock.results[i].value)
    expect(Object.keys(register.mock.calls[i][0])).toEqual(names)
  })
})
