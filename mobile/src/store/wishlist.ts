import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { appStorage } from '../lib/storage'
import type { SetCard, WishlistEntry } from '../lib/types'
import { api } from '../lib/api'
import { useAuth } from './auth'

export type Alerts = { notifyPrice: boolean; notifyStock: boolean; priceWhenAdded: number | null }

type WishlistState = {
  items: SetCard[]
  alerts: Record<number, Alerts>
  /** True once the list mirrors the signed-in account. */
  synced: boolean
  toggle: (set: SetCard) => void
  has: (id: number) => boolean
  setAlerts: (id: number, patch: Partial<Pick<Alerts, 'notifyPrice' | 'notifyStock'>>) => void
  fromServer: (entries: WishlistEntry[]) => void
  reset: () => void
}

/**
 * Guests keep their wishlist on the device. Once signed in it lives on the server (so price-drop and
 * back-in-stock emails work) and every change is mirrored there optimistically.
 */
export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      alerts: {},
      synced: false,
      toggle: (s) => {
        const had = get().items.some((i) => i.id === s.id)
        set((state) => ({
          items: had ? state.items.filter((i) => i.id !== s.id) : [s, ...state.items],
          alerts: had ? state.alerts : { ...state.alerts, [s.id]: { notifyPrice: true, notifyStock: true, priceWhenAdded: s.price } },
        }))
        if (useAuth.getState().token) {
          api(`/me/wishlist/${s.id}`, { method: had ? 'DELETE' : 'PUT' }).catch(() => undefined)
        }
      },
      has: (id) => get().items.some((i) => i.id === id),
      setAlerts: (id, patch) => {
        set((state) => ({ alerts: { ...state.alerts, [id]: { ...(state.alerts[id] ?? { notifyPrice: true, notifyStock: true, priceWhenAdded: null }), ...patch } } }))
        if (useAuth.getState().token) {
          api(`/me/wishlist/${id}`, { method: 'PUT', body: patch }).catch(() => undefined)
        }
      },
      fromServer: (entries) =>
        set({
          synced: true,
          items: entries.map((e) => e.set),
          alerts: Object.fromEntries(
            entries.map((e) => [e.set.id, { notifyPrice: e.notifyPrice, notifyStock: e.notifyStock, priceWhenAdded: e.priceWhenAdded }]),
          ),
        }),
      reset: () => set({ items: [], alerts: {}, synced: false }),
    }),
    { name: 'brickhouse-wishlist', storage: appStorage },
  ),
)

/** Merges the guest wishlist into the account and loads the server copy. */
export async function syncWishlist() {
  const ids = useWishlist.getState().items.map((i) => i.id)
  const entries = await api<WishlistEntry[]>('/me/wishlist/merge', { method: 'POST', body: { setIds: ids } })
  useWishlist.getState().fromServer(entries)
}
