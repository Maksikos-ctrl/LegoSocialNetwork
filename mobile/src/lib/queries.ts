import { useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import type { SetCard, SetDetails, ShopConfig, Theme, User } from './types'
import { useAuth } from '../store/auth'

export const useThemes = () =>
  useQuery({ queryKey: ['themes'], queryFn: () => api<Theme[]>('/themes'), staleTime: 5 * 60_000 })

export const useFeatured = (limit = 8) =>
  useQuery({ queryKey: ['featured', limit], queryFn: () => api<SetCard[]>('/sets/featured', { query: { limit } }) })

export const useSet = (slug: string) =>
  useQuery({ queryKey: ['set', slug], queryFn: () => api<SetDetails>(`/sets/${slug}`), enabled: !!slug })

export const useShopConfig = () =>
  useQuery({ queryKey: ['shop-config'], queryFn: () => api<ShopConfig>('/shop/config'), staleTime: 10 * 60_000 })

/** Ids of the sets the signed-in collector owns. */
export const useOwned = () => {
  const token = useAuth((s) => s.token)
  return useQuery({ queryKey: ['collection', token], queryFn: () => api<number[]>('/me/collection'), enabled: !!token })
}

/** Reloads the signed-in user (points balance, profile). */
export function useRefreshMe() {
  const setUser = useAuth((s) => s.setUser)
  return useCallback(async () => {
    if (!useAuth.getState().token) return
    try {
      setUser(await api<User>('/auth/me'))
    } catch {
      /* stale token: api() already signed out */
    }
  }, [setUser])
}
