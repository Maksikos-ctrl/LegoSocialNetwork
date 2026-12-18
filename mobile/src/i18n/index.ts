import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getLocales } from 'expo-localization'
import { appStorage } from '../lib/storage'
import { en, type MessageKey, type Messages, type Msg, type Plural } from './en'
import { sk } from './sk'
import { cs } from './cs'
import { ru } from './ru'

export type Lang = 'en' | 'sk' | 'cs' | 'ru'

export const LANGS: { code: Lang; native: string; locale: string }[] = [
  { code: 'en', native: 'English', locale: 'en-IE' },
  { code: 'sk', native: 'Slovenčina', locale: 'sk-SK' },
  { code: 'cs', native: 'Čeština', locale: 'cs-CZ' },
  { code: 'ru', native: 'Русский', locale: 'ru-RU' },
]

const DICTS: Record<Lang, Messages> = { en, sk, cs, ru }

/** First supported language from the phone settings, English otherwise. */
function detect(): Lang {
  try {
    for (const l of getLocales()) {
      const code = (l.languageCode ?? '').toLowerCase()
      if (code === 'sk' || code === 'cs' || code === 'ru' || code === 'en') return code
    }
  } catch {
    /* no locale info */
  }
  return 'en'
}

type LangState = { lang: Lang; setLang: (lang: Lang) => void }

export const useLang = create<LangState>()(
  persist((set) => ({ lang: detect(), setLang: (lang) => set({ lang }) }), { name: 'brickhouse-lang', storage: appStorage }),
)

export const localeOf = (lang: Lang) => LANGS.find((l) => l.code === lang)!.locale

/** Plural category without relying on Intl.PluralRules, which Hermes does not always ship. */
function pluralOf(lang: Lang, n: number): keyof Plural {
  const i = Math.abs(Math.trunc(n))
  if (!Number.isInteger(n)) return 'other'
  if (lang === 'ru') {
    if (i % 10 === 1 && i % 100 !== 11) return 'one'
    if (i % 10 >= 2 && i % 10 <= 4 && (i % 100 < 12 || i % 100 > 14)) return 'few'
    return 'many'
  }
  if (lang === 'sk' || lang === 'cs') {
    if (i === 1) return 'one'
    if (i >= 2 && i <= 4) return 'few'
    return 'other'
  }
  return i === 1 ? 'one' : 'other'
}

type Vars = Record<string, string | number>

/** Translates outside React (always uses the current language). */
export function translate(key: MessageKey, vars?: Vars, lang: Lang = useLang.getState().lang): string {
  const msg: Msg = DICTS[lang][key] ?? en[key]
  let text: string
  if (typeof msg === 'string') {
    text = msg
  } else {
    const cat = pluralOf(lang, Number(vars?.count ?? 0))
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
