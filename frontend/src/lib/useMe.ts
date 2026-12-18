import { useCallback } from 'react'
import { api } from './api'
import type { User } from './types'
import { useAuth } from '../store/auth'

/** Re-reads the signed-in user (points balance, handle...) after something changed it. */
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
