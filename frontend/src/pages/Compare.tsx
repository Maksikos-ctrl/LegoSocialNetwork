import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { Plus, Scale, ShoppingBag, Trophy, X } from 'lucide-react'
import clsx from 'clsx'
import { api } from '../lib/api'
import type { SetCard } from '../lib/types'
import { formatNumber, formatPrice } from '../lib/format'
import { useCompare, MAX_COMPARE } from '../store/compare'
import { SetImage } from '../components/SetImage'
import { Stars } from '../components/Stars'
import { Empty } from '../components/Empty'
import { useAddToCart } from '../components/useAddToCart'
import { useT, type MessageKey } from '../i18n'
import { Seo } from '../components/Seo'

type RowDef = {
  label: MessageKey
  value: (s: SetCard) => number | null
  show: (s: SetCard) => React.ReactNode
  /** Which value wins: the highest or the lowest. */
  best?: 'max' | 'min'
}

const ROWS: RowDef[] = [
  { label: 'compare.price', value: (s) => s.price, show: (s) => formatPrice(s.price), best: 'min' },
  { label: 'compare.pieces', value: (s) => s.pieces, show: (s) => formatNumber(s.pieces), best: 'max' },
  { label: 'compare.perPiece', value: (s) => (s.pieces ? s.price / s.pieces : null), show: (s) => (s.pieces ? formatPrice(s.price / s.pieces, 3) : '—'), best: 'min' },
  { label: 'compare.minifigs', value: (s) => s.minifigs, show: (s) => s.minifigs || '—', best: 'max' },
  { label: 'compare.rating', value: (s) => (s.reviewCount ? s.rating : null), show: (s) => (s.reviewCount ? <span className="inline-flex items-center gap-1.5"><Stars value={s.rating} size={13} /> {s.rating.toFixed(1)}</span> : '—'), best: 'max' },
  { label: 'compare.age', value: (s) => s.ageMin, show: (s) => `${s.ageMin}+` },
  { label: 'compare.year', value: (s) => s.releaseYear, show: (s) => s.releaseYear },
  { label: 'compare.discount', value: (s) => s.discountPercent || null, show: (s) => (s.discountPercent ? `−${s.discountPercent}%` : '—'), best: 'max' },
  { label: 'compare.stock', value: (s) => s.stock, show: (s) => (s.stock > 0 ? formatNumber(s.stock) : '0') },
]

export default function Compare() {
  const t = useT()
  const picked = useCompare((s) => s.items)
  const remove = useCompare((s) => s.remove)
  const addToCart = useAddToCart()
  const ids = picked.map((s) => s.id)
  // fresh prices and stock from the server, falling back to what was saved
  const { data } = useQuery({
    queryKey: ['compare', ids],
    queryFn: () => api<SetCard[]>('/sets/by-ids', { query: { ids: ids.join(',') } }),
    enabled: ids.length > 0,
  })
  const sets = ids.map((id) => data?.find((s) => s.id === id) ?? picked.find((s) => s.id === id)!).filter(Boolean)

  if (!sets.length) {
    return (
      <div className="pt-32">
        <Empty title={t('compare.emptyTitle')} text={t('compare.emptyText')} action={<Link to="/catalog" className="btn-yellow">{t('common.browseCatalog')}</Link>} />
      </div>
    )
  }

  const winner = (row: RowDef) => {
    if (!row.best || sets.length < 2) return null
    const vals = sets.map(row.value).filter((v): v is number => v !== null)
    if (vals.length < 2) return null
    const target = row.best === 'max' ? Math.max(...vals) : Math.min(...vals)
    return vals.filter((v) => v === target).length === 1 ? target : null
  }

  const cols = `180px repeat(${MAX_COMPARE}, minmax(200px, 1fr))`

  return (
    <div className="mx-auto max-w-7xl px-6 pt-32">
      <Seo title={t('seo.compare')} noindex />
      <div className="flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-2xl bg-brick-yellow text-coal"><Scale size={22} /></span>
        <h1 className="font-display text-4xl font-black sm:text-5xl">{t('compare.title')}</h1>
      </div>
      <p className="mt-3 text-black/60">{t('compare.subtitle')}</p>

      <div className="-mx-6 mt-10 overflow-x-auto px-6 pb-6">
        <div className="grid min-w-[820px] gap-3" style={{ gridTemplateColumns: cols }}>
          <div />
          <AnimatePresence mode="popLayout">
            {sets.map((s, i) => (
              <motion.div key={s.id} layout initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ delay: i * 0.06 }} className="relative flex flex-col rounded-[28px] bg-white p-4 ring-1 ring-black/5">
                <button onClick={() => remove(s.id)} className="absolute right-3 top-3 z-10 grid size-8 place-items-center rounded-full bg-black/5 hover:bg-black/10" aria-label={t('compare.remove', { name: s.name })}><X size={15} /></button>
                <Link to={`/sets/${s.slug}`} className="block aspect-square rounded-2xl bg-[#f6f3ec] p-4"><SetImage src={s.imageUrl} alt={s.name} color={s.theme.color} className="h-full w-full" /></Link>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-black/60"><span className="size-2 rounded-full" style={{ background: s.theme.color }} />{s.theme.name} · #{s.setNumber.replace(/-1$/, '')}</p>
                <Link to={`/sets/${s.slug}`} className="mt-1 font-display text-sm font-semibold leading-snug hover:underline">{s.name}</Link>
                <button disabled={s.stock <= 0} onClick={(e) => addToCart(s, e.currentTarget)} className="btn-yellow mt-auto w-full py-2.5 text-sm"><ShoppingBag size={15} /> {t('common.addToCart')}</button>
              </motion.div>
            ))}
            {Array.from({ length: MAX_COMPARE - sets.length }).map((_, i) => (
              <Link key={`add-${i}`} to="/catalog" className="grid place-items-center rounded-[28px] border-2 border-dashed border-black/10 p-6 text-center text-sm font-medium text-black/60 transition hover:border-black/25 hover:text-ink">
                <span className="flex flex-col items-center gap-2"><Plus size={26} /> {t('compare.add')}</span>
              </Link>
            ))}
          </AnimatePresence>

          {ROWS.map((row) => {
            const win = winner(row)
            return (
              <div key={row.label} className="contents">
                <div className="flex items-center rounded-2xl px-2 text-sm font-semibold text-black/60">{t(row.label)}</div>
                {sets.map((s) => {
                  const isWin = win !== null && row.value(s) === win
                  return (
                    <motion.div layout key={s.id} className={clsx('flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold', isWin ? 'bg-brick-green/10 text-brick-green' : 'bg-white ring-1 ring-black/5')}>
                      {row.show(s)}
                      {isWin && <Trophy size={15} />}
                    </motion.div>
                  )
                })}
                {Array.from({ length: MAX_COMPARE - sets.length }).map((_, i) => <div key={i} />)}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
