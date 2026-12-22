import React, { createContext, useContext, useEffect, useRef } from 'react'
import { initialFeatures, onStand } from './brojs'
import { api, useFeaturesQuery } from '../api/baseApi'
import { useAppDispatch } from '../api/store'

const Features = createContext(initialFeatures)
export const useFeatures = () => useContext(Features)

// One subscription for all screens, including the menu and an already open chat.
export function FeatureProvider({ children }: { children: React.ReactNode }) {
  const { data, isError } = useFeaturesQuery(undefined, {
    skip: !onStand, pollingInterval: 15000, skipPollingIfUnfocused: true,
    refetchOnFocus: true, refetchOnReconnect: true,
  })
  const current = data ?? initialFeatures
  // Do not resurrect the last AI session when the server cannot verify the policy.
  const policy = onStand && (!data || isError)
    ? { ...current, aiagent: false, chatAvailable: false }
    : current
  const dispatch = useAppDispatch()
  const { loyaltyProgram, birthdayBonus, birthdayBonusAmount, birthdayDaysBefore, birthdayDaysAfter } = policy
  const club = [loyaltyProgram, birthdayBonus, birthdayBonusAmount, birthdayDaysBefore, birthdayDaysAfter].join('/')
  const previous = useRef(club)
  useEffect(() => {
    if (previous.current !== club) dispatch(api.util.invalidateTags(['Account']))
    previous.current = club
  }, [club, dispatch])
  return <Features.Provider value={policy}>{children}</Features.Provider>
}
