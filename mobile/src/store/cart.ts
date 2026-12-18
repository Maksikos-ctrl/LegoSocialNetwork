import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { appStorage } from '../lib/storage'
import type { SetCard } from '../lib/types'

export type CartItem = Pick<SetCard, 'id' | 'slug' | 'name' | 'imageUrl' | 'price' | 'stock' | 'setNumber'> & {
  quantity: number
}

type CartState = {
  items: CartItem[]
  promoCode: string
  add: (set: SetCard, qty?: number) => void
  setQuantity: (id: number, qty: number) => void
  remove: (id: number) => void
  clear: () => void
  setPromo: (code: string) => void
}

const MAX_PER_SET = 20

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      promoCode: '',
      add: (s, qty = 1) =>
        set((state) => {
          const limit = Math.min(MAX_PER_SET, s.stock)
          const existing = state.items.find((i) => i.id === s.id)
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.id === s.id ? { ...i, quantity: Math.min(limit, i.quantity + qty), price: s.price, stock: s.stock } : i,
              ),
            }
          }
          const { id, slug, name, imageUrl, price, stock, setNumber } = s
          return { items: [...state.items, { id, slug, name, imageUrl, price, stock, setNumber, quantity: Math.min(limit, qty) }] }
        }),
      setQuantity: (id, qty) =>
        set((state) => ({
          items: state.items.map((i) => (i.id === id ? { ...i, quantity: Math.max(1, Math.min(qty, i.stock, MAX_PER_SET)) } : i)),
        })),
      remove: (id) => set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
      clear: () => set({ items: [], promoCode: '' }),
      setPromo: (promoCode) => set({ promoCode }),
    }),
    { name: 'brickhouse-cart', storage: appStorage },
  ),
)

export const useCartCount = () => useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0))
