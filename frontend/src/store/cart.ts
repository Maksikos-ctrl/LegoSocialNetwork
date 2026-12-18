import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SetCard } from '../lib/types'

export type CartItem = Pick<SetCard, 'id' | 'slug' | 'name' | 'imageUrl' | 'price' | 'stock' | 'setNumber'> & {
  quantity: number
  /** A single part from a MOC's parts list: id is then -partId, slug the MOC's slug. */
  partId?: number
  colorHex?: string
}

/** What a part line needs to go into the cart. */
export type CartPart = { partId: number; mocSlug: string; name: string; partNumber: string; colorHex: string; unitPrice: number; quantity: number }

export const MAX_PER_PART = 999

type CartState = {
  items: CartItem[]
  promoCode: string
  add: (set: SetCard, qty?: number) => void
  addParts: (parts: CartPart[]) => void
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
      addParts: (parts) =>
        set((state) => {
          const items = [...state.items]
          for (const p of parts) {
            const id = -p.partId
            const existing = items.findIndex((i) => i.id === id)
            if (existing >= 0) {
              items[existing] = { ...items[existing], quantity: Math.min(MAX_PER_PART, items[existing].quantity + p.quantity) }
            } else {
              items.push({ id, partId: p.partId, slug: p.mocSlug, name: p.name, imageUrl: null, price: p.unitPrice, stock: MAX_PER_PART,
                setNumber: p.partNumber, colorHex: p.colorHex, quantity: Math.min(MAX_PER_PART, p.quantity) })
            }
          }
          return { items }
        }),
      setQuantity: (id, qty) =>
        set((state) => ({
          items: state.items.map((i) => (i.id === id ? { ...i, quantity: Math.max(1, Math.min(qty, i.stock, i.partId ? MAX_PER_PART : MAX_PER_SET)) } : i)),
        })),
      remove: (id) => set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
      clear: () => set({ items: [], promoCode: '' }),
      setPromo: (promoCode) => set({ promoCode }),
    }),
    { name: 'brickhouse-cart' },
  ),
)

export const useCartCount = () => useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0))

/** The cart as the API expects it. */
export const cartLines = (items: CartItem[]) =>
  items.map((i) => (i.partId ? { partId: i.partId, quantity: i.quantity } : { setId: i.id, quantity: i.quantity }))
