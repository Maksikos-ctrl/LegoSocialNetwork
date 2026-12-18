import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Hash, LoaderCircle, Search } from 'lucide-react'
import clsx from 'clsx'
import { api } from '../lib/api'
import type { Suggestions } from '../lib/types'
import { formatPrice } from '../lib/format'
import { SetImage } from './SetImage'
import { Avatar } from './Avatar'
import { useT } from '../i18n'

type Item = { key: string; to: string }

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}

/** Navbar search with instant suggestions: sets (also by set number), themes and collectors. Keyboard friendly. */
export function SearchBox({ onDone, className, inputClassName }: { onDone?: () => void; className?: string; inputClassName?: string }) {
  const t = useT()
  const navigate = useNavigate()
  const listId = useId()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const boxRef = useRef<HTMLFormElement>(null)
  const q = useDebounced(query.trim(), 180)

  const { data, isFetching } = useQuery({
    queryKey: ['suggest', q],
    queryFn: ({ signal }) => api<Suggestions>('/search/suggest', { query: { q }, signal }),
    enabled: q.length >= 2,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })
  const s = q.length >= 2 ? data : undefined

  const items: Item[] = [
    ...(s?.sets ?? []).map((x) => ({ key: `s${x.id}`, to: `/sets/${x.slug}` })),
    ...(s?.themes ?? []).map((x) => ({ key: `t${x.slug}`, to: `/catalog?theme=${x.slug}` })),
    ...(s?.collectors ?? []).map((x) => ({ key: `c${x.handle}`, to: `/u/${x.handle}` })),
  ]
  const allResults = { key: 'all', to: `/catalog?q=${encodeURIComponent(query.trim())}` }
  const nav = [...items, allResults]

  useEffect(() => setActive(-1), [q])

  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

  const go = (to: string) => {
    setOpen(false)
    setQuery('')
    onDone?.()
    navigate(to)
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (!open || q.length < 2) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % nav.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a <= 0 ? nav.length - 1 : a - 1)) }
    else if (e.key === 'Escape') setOpen(false)
  }

  const idx = (key: string) => nav.findIndex((n) => n.key === key)
  const optionClass = (key: string) =>
    clsx('flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition', idx(key) === active ? 'bg-brick-yellow/40' : 'hover:bg-black/5')

  return (
    <form
      ref={boxRef}
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        go(active >= 0 ? nav[active].to : allResults.to)
      }}
      className={clsx('relative', className)}
    >
      <label className="relative block w-full">
        <span className="sr-only">{t('nav.search')}</span>
        {isFetching ? (
          <LoaderCircle size={17} className="absolute left-4 top-1/2 -translate-y-1/2 animate-spin text-black/40" />
        ) : (
          <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-black/40" />
        )}
        <input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder={t('nav.search')}
          role="combobox"
          aria-expanded={open && q.length >= 2}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${nav[active].key}` : undefined}
          className={clsx('w-full rounded-full bg-black/5 py-2.5 pl-11 pr-4 text-sm outline-none transition focus:bg-white focus:ring-2 focus:ring-brick-yellow', inputClassName)}
        />
      </label>

      <AnimatePresence>
        {open && q.length >= 2 && s && (
          <motion.div
            id={listId}
            role="listbox"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-x-0 top-full z-50 mt-2 max-h-[70vh] min-w-[320px] overflow-y-auto rounded-3xl bg-white p-2 text-ink shadow-2xl shadow-black/15 ring-1 ring-black/5"
          >
            {items.length === 0 && <p className="px-3 py-4 text-sm text-black/50">{t('search.nothing', { q })}</p>}

            {s.sets.length > 0 && <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-black/40">{t('search.sets')}</p>}
            {s.sets.map((x) => (
              <button type="button" role="option" id={`${listId}-s${x.id}`} aria-selected={idx(`s${x.id}`) === active} key={x.id} onClick={() => go(`/sets/${x.slug}`)} className={optionClass(`s${x.id}`)}>
                <span className="size-11 shrink-0 rounded-xl bg-[#f6f3ec] p-1"><SetImage src={x.imageUrl} alt="" color={x.theme.color} className="h-full w-full" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold"><Highlight text={x.name} q={q} /></span>
                  <span className="flex items-center gap-1 text-xs text-black/45"><Hash size={11} /><Highlight text={x.setNumber.replace(/-1$/, '')} q={q} /> · {x.theme.name}</span>
                </span>
                <span className="text-right text-sm font-semibold">
                  {formatPrice(x.price)}
                  {x.oldPrice && <span className="block text-[11px] font-normal text-black/40 line-through">{formatPrice(x.oldPrice)}</span>}
                </span>
              </button>
            ))}

            {s.themes.length > 0 && <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-black/40">{t('search.themes')}</p>}
            <div className="flex flex-wrap gap-1 px-1">
              {s.themes.map((x) => (
                <button type="button" role="option" id={`${listId}-t${x.slug}`} aria-selected={idx(`t${x.slug}`) === active} key={x.slug} onClick={() => go(`/catalog?theme=${x.slug}`)} className={clsx(optionClass(`t${x.slug}`), 'w-auto py-1.5 text-sm font-medium')}>
                  <span className="size-2.5 rounded-full" style={{ background: x.color }} /> {x.name}
                </button>
              ))}
            </div>

            {s.collectors.length > 0 && <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-black/40">{t('search.collectors')}</p>}
            {s.collectors.map((x) => (
              <button type="button" role="option" id={`${listId}-c${x.handle}`} aria-selected={idx(`c${x.handle}`) === active} key={x.handle} onClick={() => go(`/u/${x.handle}`)} className={optionClass(`c${x.handle}`)}>
                <Avatar collector={x} size={32} />
                <span className="text-sm font-semibold">{x.name}</span>
                <span className="text-xs text-black/45">@{x.handle}</span>
              </button>
            ))}

            <button type="button" id={`${listId}-all`} onClick={() => go(allResults.to)} className={clsx(optionClass('all'), 'mt-1 justify-between text-sm font-semibold')}>
              {t('search.all', { q: query.trim() })} <ArrowRight size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  )
}

function Highlight({ text, q }: { text: string; q: string }) {
  const i = text.toLowerCase().indexOf(q.toLowerCase())
  if (i < 0 || !q) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-brick-yellow/60 px-0.5 text-inherit">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  )
}
