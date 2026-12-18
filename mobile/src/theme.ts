import { useColorScheme } from 'react-native'
import { useSettings } from './store/settings'

const brand = {
  yellow: '#ffd500',
  red: '#e3000b',
  blue: '#006cb7',
  green: '#00a650',
  ink: '#121110',
}

export const light = {
  ...brand,
  dark: false,
  bg: '#f7f5f0',
  card: '#ffffff',
  cardAlt: '#efece5',
  text: '#1a1816',
  muted: '#6b665f',
  border: '#e4e0d8',
  primary: brand.ink,
  onPrimary: '#ffffff',
}

export type Colors = typeof light

export const dark: Colors = {
  ...brand,
  dark: true,
  bg: '#121110',
  card: '#1d1b19',
  cardAlt: '#262321',
  text: '#f3f1ec',
  muted: '#a39e96',
  border: '#2e2b28',
  primary: brand.yellow,
  onPrimary: brand.ink,
}

/** Light or dark palette: follows the system until the user picks one in Settings. */
export function useColors(): Colors {
  const system = useColorScheme()
  const mode = useSettings((s) => s.mode)
  const isDark = mode === 'dark' || (mode === 'system' && system === 'dark')
  return isDark ? dark : light
}

export const radius = { sm: 10, md: 16, lg: 24 }
