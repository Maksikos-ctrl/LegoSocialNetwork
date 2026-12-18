import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, X } from 'lucide-react'
import { api } from '../lib/api'
import type { SetDetails, Suggestions } from '../lib/types'
import { formatPrice } from '../lib/format'
import { useT } from '../i18n'
import { SetImage } from './SetImage'

export type PickedSet = { id: number; name: string; setNumber: string; imageUrl: string | null; price: number }

/** Preselects the set named by a slug in the URL, e.g. /market/sell?set=at-at-75313. */
export function usePresetSet(slug: string | null, apply: (s: PickedSet) => void) {
  const [done, setDone] = useState(false)
  const { data } = useQuery({ queryKey: ['set', slug], queryFn: () => api<SetDetails>(`/sets/${slug}`), enabled: !!slug && !done })
  useEffect(() => {
    if (!data || done) return
    const s = data.set
    apply({ id: s.id, name: s.name, setNumber: s.setNumber, imageUrl: s.imageUrl, price: s.price })
    setDone(true)
  }, [data, done, apply])
}

/** Search box that picks one set from the catalog. */
export function SetPicker({ value, onChange, label }: { value: PickedSet | null; onChange: (s: PickedSet | null) => void; label: string }) {
  const t = useT()
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  useEffect(() => { const id = setTimeout(() => setDebounced(q.trim()), 250); return () => clearTimeout(id) }, [q])
  const found = useQuery({
    queryKey: ['suggest', debounced],
    queryFn: () => api<Suggestions>('/search/suggest', { query: { q: debounced } }),
    enabled: debounced.length >= 2,
  })

  if (value) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-white p-2 ring-1 ring-black/10">
        <span className="size-12 shrink-0 rounded-xl bg-[#f6f3ec] p-1"><SetImage src={value.imageUrl} alt="" className="h-full w-full" /></span>
        <span className="min-w-0 flex-1 text-sm"><b className="block truncate">{value.name}</b><span className="text-black/60">{value.setNumber} · {formatPrice(value.price)}</span></span>
        <button type="button" onClick={() => onChange(null)} className="grid size-9 place-items-center rounded-full hover:bg-black/5" aria-label={t('common.remove')}><X size={16} /></button>
      </div>
    )
  }
  return (
    <div className="relative">
      <Search size={16} className="absolute left-4 top-[1.35rem] -translate-y-1/2 text-black/35" />
      <input className="input pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder={label} aria-label={label} />
      {found.data && debounced.length >= 2 && (
        <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-2xl bg-white p-1 shadow-xl ring-1 ring-black/10">
          {found.data.sets.length ? found.data.sets.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => { onChange({ id: s.id, name: s.name, setNumber: s.setNumber, imageUrl: s.imageUrl, price: s.price }); setQ('') }}
                className="flex w-full items-center gap-3 rounded-xl p-2 text-left text-sm hover:bg-black/5">
                <span className="size-10 shrink-0 rounded-lg bg-[#f6f3ec] p-0.5"><SetImage src={s.imageUrl} alt="" className="h-full w-full" /></span>
                <span className="min-w-0 flex-1"><b className="block truncate">{s.name}</b><span className="text-xs text-black/60">{s.setNumber}</span></span>
              </button>
            </li>
          )) : <li className="p-3 text-sm text-black/60">{t('search.nothing', { q: debounced })}</li>}
        </ul>
      )}
    </div>
  )
}
