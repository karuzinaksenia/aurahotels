import { api } from '../../app/api/baseApi'

export const {
  useImportFavoritesMutation,
  useSetFavoriteMutation,
} = api.injectEndpoints({
  endpoints: builder => ({
    importFavorites: builder.mutation<null, { owner: string, ids: string[] }>({
      query: body => ({ url: '/accounts/favorites/import', method: 'POST', body }), invalidatesTags: ['Account'],
    }),
    setFavorite: builder.mutation<null, { hotel: string, saved: boolean }>({
      query: ({ hotel, saved }) => ({ url: '/accounts/favorites/' + encodeURIComponent(hotel), method: 'PUT', body: { saved } }),
      invalidatesTags: ['Account'],
    }),
  }),
})
