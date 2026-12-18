import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SetCard } from '../lib/types'

export const MAX_COMPARE = 3

type CompareState = {
  items: SetCard[]
  /** Returns false when the list is already full. */
  toggle: (set: SetCard) => boolean
  remove: (id: number) => void
  clear: () => void
}

export const useCompare = create<CompareState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (s) => {
        const items = get().items
        if (items.some((i) => i.id === s.id)) {
          set({ items: items.filter((i) => i.id !== s.id) })
          return true
        }
        if (items.length >= MAX_COMPARE) return false
        set({ items: [...items, s] })
        return true
      },
      remove: (id) => set((st) => ({ items: st.items.filter((i) => i.id !== id) })),
      clear: () => set({ items: [] }),
    }),
    { name: 'brickhouse-compare' },
  ),
)
