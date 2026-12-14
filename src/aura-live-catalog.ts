import { features } from './__data__/brojs'
import { useMemo } from 'react'
import { useAddedHotelsQuery, useHotelRatingsQuery } from './__data__/api'
import { hotels } from './aura-catalog'

export function useCatalogue() {
  const { data, isLoading } = useAddedHotelsQuery(undefined, { refetchOnMountOrArgChange: true })
  const { data: ratings } = useHotelRatingsQuery(undefined, { refetchOnMountOrArgChange: true, skip: !features.hotelReviews, pollingInterval: 10000 })
  const entries = useMemo(() => [...hotels, ...(data ?? [])].map(hotel => ({
    ...hotel, rating: ratings?.[hotel.id]?.rating ?? hotel.catalogueRating ?? 0, reviewCount: ratings?.[hotel.id]?.reviewCount ?? 0,
  })), [data, ratings])
  return { entries, isLoading }
}
