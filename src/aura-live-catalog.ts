import { features } from './__data__/brojs'
import { useMemo } from 'react'
import { useInventoryQuery, useAddedHotelsQuery, useHotelRatingsQuery } from './__data__/api'
import { hotels } from './aura-catalog'

export function useCatalogue() {
  const { data, isLoading } = useAddedHotelsQuery(undefined, { refetchOnMountOrArgChange: true })
  const { data: inventory } = useInventoryQuery(undefined, { refetchOnMountOrArgChange: 15, pollingInterval: 60000 })
  const { data: ratings } = useHotelRatingsQuery(undefined, { refetchOnMountOrArgChange: true, skip: !features.hotelReviews, pollingInterval: 10000 })
  const entries = useMemo(() => [...hotels, ...(data ?? [])].map(hotel => ({
    ...hotel, ...inventory?.find(entry => entry.id === hotel.id), rating: ratings?.[hotel.id]?.rating ?? hotel.catalogueRating ?? 0, reviewCount: ratings?.[hotel.id]?.reviewCount ?? 0,
  })), [data, ratings, inventory])
  return { entries, isLoading }
}
