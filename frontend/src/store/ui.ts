import { create } from 'zustand'

export type Flyer = { id: number; src: string | null; from: DOMRect }
export type Toast = { id: number; title: string; tone?: 'default' | 'error' }

type UiState = {
  cartOpen: boolean
  setCartOpen: (open: boolean) => void
  flyers: Flyer[]
  fly: (src: string | null, from: DOMRect) => void
  land: (id: number) => void
  cartPulse: number
  toasts: Toast[]
  toast: (title: string, tone?: Toast['tone']) => void
  dismiss: (id: number) => void
}

let seq = 0

export const useUi = create<UiState>()((set) => ({
  cartOpen: false,
  setCartOpen: (cartOpen) => set({ cartOpen }),
  flyers: [],
  fly: (src, from) => set((s) => ({ flyers: [...s.flyers, { id: ++seq, src, from }] })),
  land: (id) => set((s) => ({ flyers: s.flyers.filter((f) => f.id !== id), cartPulse: s.cartPulse + 1 })),
  cartPulse: 0,
  toasts: [],
  toast: (title, tone = 'default') => {
    const id = ++seq
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, title, tone }] }))
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3200)
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))
