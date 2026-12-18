import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Globe } from 'lucide-react'
import clsx from 'clsx'
import { LANGS, useLang, useT } from '../i18n'

export function LanguageSwitcher({ variant = 'pill' }: { variant?: 'pill' | 'list' }) {
  const { lang, setLang } = useLang()
  const t = useT()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    window.addEventListener('mousedown', close)
    return () => window.removeEventListener('mousedown', close)
  }, [open])

  if (variant === 'list') {
    return (
      <div className="flex gap-2" role="radiogroup" aria-label={t('nav.language')}>
        {LANGS.map((l) => (
          <button
            key={l.code}
            role="radio"
            aria-checked={lang === l.code}
            onClick={() => setLang(l.code)}
            className={clsx('relative rounded-full px-4 py-2 text-sm font-bold', lang === l.code ? 'text-white' : 'bg-white/60')}
          >
            {lang === l.code && <motion.span layoutId="lang-mobile" className="absolute inset-0 rounded-full bg-ink" />}
            <span className="relative">{l.label}</span>
          </button>
        ))}
      </div>
    )
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition hover:bg-black/5"
        aria-label={t('nav.language')}
        aria-expanded={open}
      >
        <Globe size={18} />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={lang} initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }}>
            {lang.toUpperCase()}
          </motion.span>
        </AnimatePresence>
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-12 z-50 w-48 origin-top-right overflow-hidden rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-black/5"
          >
            {LANGS.map((l, i) => (
              <motion.li key={l.code} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                <button
                  role="option"
                  aria-selected={lang === l.code}
                  onClick={() => { setLang(l.code); setOpen(false) }}
                  className={clsx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-black/5', lang === l.code && 'font-semibold')}
                >
                  <span className="grid h-6 w-8 place-items-center rounded-md bg-black/5 text-[11px] font-bold">{l.label}</span>
                  {l.native}
                  {lang === l.code && <Check size={16} className="ml-auto text-brick-green" />}
                </button>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
