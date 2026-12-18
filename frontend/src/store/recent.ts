import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SetCard } from '../lib/types'

type RecentState = { items: SetCard[]; push: (set: SetCard) => void }

/** Sets the visitor opened recently, newest first. */
export const useRecent = create<RecentState>()(
  persist(
    (set) => ({
      items: [],
      push: (s) => set((state) => ({ items: [s, ...state.items.filter((i) => i.id !== s.id)].slice(0, 8) })),
    }),
    { name: 'brickhouse-recent' },
  ),
)
