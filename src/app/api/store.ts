import { setupListeners } from '@reduxjs/toolkit/query'
import { configureStore, isRejectedWithValue, type Middleware } from '@reduxjs/toolkit'
import { type TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux'

import { api, isDisabled } from './baseApi'

// A disabled operation can be the first response after a BroJS switch.
const refreshDisabled: Middleware = store => next => action => {
  const result = next(action)
  if (isRejectedWithValue(action) && isDisabled(action.payload)) {
    store.dispatch(api.util.invalidateTags(['Policy']))
  }
  return result
}

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware, refreshDisabled),
})

setupListeners(store.dispatch)

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

export const useAppDispatch = () => useDispatch<AppDispatch>()

export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector
