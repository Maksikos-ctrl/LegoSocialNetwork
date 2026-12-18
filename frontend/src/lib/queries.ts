import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import type { Facets, SetCard, SetDetails, Theme } from './types'

export const useThemes = () =>
  useQuery({ queryKey: ['themes'], queryFn: () => api<Theme[]>('/themes'), staleTime: 5 * 60_000 })

export const useFeatured = (limit = 8) =>
  useQuery({ queryKey: ['featured', limit], queryFn: () => api<SetCard[]>('/sets/featured', { query: { limit } }) })

export const useFacets = () =>
  useQuery({ queryKey: ['facets'], queryFn: () => api<Facets>('/sets/facets'), staleTime: 5 * 60_000 })

export const useSet = (slug: string) =>
  useQuery({ queryKey: ['set', slug], queryFn: () => api<SetDetails>(`/sets/${slug}`) })
