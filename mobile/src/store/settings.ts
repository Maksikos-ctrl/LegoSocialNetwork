import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { appStorage } from '../lib/storage'

export type ThemeMode = 'light' | 'dark' | 'system'

type SettingsState = { mode: ThemeMode; setMode: (mode: ThemeMode) => void }

export const useSettings = create<SettingsState>()(
  persist((set) => ({ mode: 'system', setMode: (mode) => set({ mode }) }), { name: 'brickhouse-theme', storage: appStorage }),
)
