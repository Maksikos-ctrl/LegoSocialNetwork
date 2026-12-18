import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '../lib/types'
import { secureStorage } from '../lib/storage'

type AuthState = {
  token: string | null
  user: User | null
  login: (token: string, user: User) => void
  setUser: (user: User) => void
  logout: () => void
}

/** Same JWT accounts as the website: the token from /auth/login is kept in the device's secure store. */
export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      login: (token, user) => set({ token, user }),
      setUser: (user) => set({ user }),
      logout: () => set({ token: null, user: null }),
    }),
    { name: 'brickhouse-auth', storage: secureStorage },
  ),
)
