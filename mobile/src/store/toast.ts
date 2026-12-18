import { create } from 'zustand'

type Toast = { id: number; text: string; kind: 'ok' | 'error' }

type ToastState = { current: Toast | null; show: (text: string, kind?: Toast['kind']) => void; hide: () => void }

let seq = 0

export const useToast = create<ToastState>()((set) => ({
  current: null,
  show: (text, kind = 'ok') => set({ current: { id: ++seq, text, kind } }),
  hide: () => set({ current: null }),
}))

export const toast = (text: string, kind?: Toast['kind']) => useToast.getState().show(text, kind)
