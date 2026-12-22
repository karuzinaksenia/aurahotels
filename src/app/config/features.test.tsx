import React from 'react'
import { test, expect } from '@jest/globals'
import { screen, waitFor } from '@testing-library/react'
import { page, refresh, policy } from '../../../tests/ui'
import { useFeatures } from './features'
import { policyFor } from '../../../stubs/api/platform/feature-policy'

function Status() {
  const features = useFeatures()
  return <output>{features.aiagent ? 'online' : 'offline'}</output>
}

test('a failed policy refresh cannot leave an enabled AI visible', async () => {
  let reachable = true
  page(<Status />, { '/features': () => reachable ? { policy, ageMs: 0 } : Response.json({}, { status: 503 }) })
  await screen.findByText('online')
  reachable = false
  await refresh()
  await waitFor(() => expect(screen.getByText('offline')).toBeTruthy())
})

test.each(['aiagent','booking','loyaltyProgram','birthdayBonus','hotelReviews','supportChat'] as const)(
  '%s obeys the published switch even when value is true or the row disappears', key => {
    const on = { on: true }
    const flags = { aiagent: on, supportChat: on, loyaltyProgram: on, [key]: on }
    expect(policyFor(flags, {}, true)[key]).toBe(true)
    expect(policyFor({ ...flags, [key]: { on: false, value: 'true' } }, {}, true)[key]).toBe(false)
    expect(policyFor({ ...flags, [key]: undefined }, {}, true)[key]).toBe(false)
  })
