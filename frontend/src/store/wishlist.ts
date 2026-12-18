import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SetCard } from '../lib/types'

type WishlistState = {
  items: SetCard[]
  toggle: (set: SetCard) => void
  has: (id: number) => boolean
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (s) =>
        set((state) => ({
          items: state.items.some((i) => i.id === s.id) ? state.items.filter((i) => i.id !== s.id) : [s, ...state.items],
        })),
      has: (id) => get().items.some((i) => i.id === id),
    }),
    { name: 'brickhouse-wishlist' },
  ),
)
