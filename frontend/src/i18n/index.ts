import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { en, type Messages, type MessageKey, type Msg } from './en'

export type Lang = 'en' | 'sk' | 'cs' | 'ru'

export const LANGS: { code: Lang; label: string; native: string; locale: string }[] = [
  { code: 'en', label: 'EN', native: 'English', locale: 'en-IE' },
  { code: 'sk', label: 'SK', native: 'Slovenčina', locale: 'sk-SK' },
  { code: 'cs', label: 'CS', native: 'Čeština', locale: 'cs-CZ' },
  { code: 'ru', label: 'RU', native: 'Русский', locale: 'ru-RU' },
]

// English ships with the app; the other languages load when chosen (smaller first download)
const DICTS: Partial<Record<Lang, Messages>> = { en }
const LOADERS: Record<Exclude<Lang, 'en'>, () => Promise<Messages>> = {
  sk: () => import('./sk').then((m) => m.sk),
  cs: () => import('./cs').then((m) => m.cs),
  ru: () => import('./ru').then((m) => m.ru),
}

/** Makes sure the texts of a language are loaded. English is always there. */
export async function loadLang(lang: Lang): Promise<void> {
  if (DICTS[lang] || lang === 'en') return
  DICTS[lang] = await LOADERS[lang]()
}

const isLang = (code: string | null): code is Lang => code === 'en' || code === 'sk' || code === 'cs' || code === 'ru'

/** ?lang=xx in a link (search engines use it for the language versions) wins over the saved choice. */
export function langFromUrl(): Lang | null {
  if (typeof location === 'undefined') return null
  const code = new URLSearchParams(location.search).get('lang')
  return isLang(code) ? code : null
}

function detect(): Lang {
  if (typeof navigator === 'undefined') return 'en'
  for (const l of navigator.languages ?? [navigator.language]) {
    const code = l.slice(0, 2).toLowerCase()
    if (code === 'sk' || code === 'cs' || code === 'ru') return code
    if (code === 'en') return 'en'
  }
  return 'en'
}

type LangState = { lang: Lang; setLang: (lang: Lang) => void }

export const useLang = create<LangState>()(
  persist((set) => ({ lang: detect(), setLang: (lang) => { loadLang(lang).then(() => set({ lang }), () => set({ lang })) } }), {
    name: 'brickhouse-lang',
    merge: (persisted, current) => ({ ...current, ...(persisted as object), ...(langFromUrl() ? { lang: langFromUrl()! } : {}) }),
  }),
)

export const localeOf = (lang: Lang) => LANGS.find((l) => l.code === lang)!.locale

type Vars = Record<string, string | number>

/** Translates outside React (always uses the current language). */
export function translate(key: MessageKey, vars?: Vars, lang = useLang.getState().lang): string {
  const msg: Msg = DICTS[lang]?.[key] ?? en[key]
  let text: string
  if (typeof msg === 'string') {
    text = msg
  } else {
    const n = Number(vars?.count ?? 0)
    const cat = new Intl.PluralRules(localeOf(lang)).select(n) as keyof typeof msg
    text = msg[cat] ?? msg.other
  }
  return vars ? text.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`)) : text
}

/** React hook: re-renders on language change. */
export function useT() {
  const lang = useLang((s) => s.lang)
  return (key: MessageKey, vars?: Vars) => translate(key, vars, lang)
}

export type { MessageKey }
