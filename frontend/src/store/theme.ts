import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeMode = 'light' | 'dark' | 'system'

type ThemeState = { mode: ThemeMode; setMode: (mode: ThemeMode) => void }

export const useThemeMode = create<ThemeState>()(
  persist((set) => ({ mode: 'system', setMode: (mode) => set({ mode }) }), { name: 'brickhouse-theme' }),
)

const media = () => window.matchMedia('(prefers-color-scheme: dark)')

export const resolveDark = (mode: ThemeMode) =>
  mode === 'dark' || (mode === 'system' && typeof window !== 'undefined' && media().matches)

/** Puts the .dark class on <html> and keeps it in sync with the OS setting in "system" mode. */
export function applyTheme(mode: ThemeMode) {
  const dark = resolveDark(mode)
  const root = document.documentElement
  if (root.classList.contains('dark') !== dark) {
    // cross-fade colours, then drop the transition so it does not slow down the rest of the UI
    root.classList.add('theme-transition')
    window.setTimeout(() => root.classList.remove('theme-transition'), 400)
  }
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#121110' : '#ffd500')
}

export function watchSystemTheme(onChange: () => void) {
  const m = media()
  m.addEventListener('change', onChange)
  return () => m.removeEventListener('change', onChange)
}
