import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { en, type Messages, type MessageKey, type Msg } from './en'
import { sk } from './sk'
import { cs } from './cs'
import { ru } from './ru'

export type Lang = 'en' | 'sk' | 'cs' | 'ru'

export const LANGS: { code: Lang; label: string; native: string; locale: string }[] = [
  { code: 'en', label: 'EN', native: 'English', locale: 'en-IE' },
  { code: 'sk', label: 'SK', native: 'Slovenčina', locale: 'sk-SK' },
  { code: 'cs', label: 'CS', native: 'Čeština', locale: 'cs-CZ' },
  { code: 'ru', label: 'RU', native: 'Русский', locale: 'ru-RU' },
]

const DICTS: Record<Lang, Messages> = { en, sk, cs, ru }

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
  persist((set) => ({ lang: detect(), setLang: (lang) => set({ lang }) }), { name: 'brickhouse-lang' }),
)

export const localeOf = (lang: Lang) => LANGS.find((l) => l.code === lang)!.locale

type Vars = Record<string, string | number>

/** Translates outside React (always uses the current language). */
export function translate(key: MessageKey, vars?: Vars, lang = useLang.getState().lang): string {
  const msg: Msg = DICTS[lang][key] ?? en[key]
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
