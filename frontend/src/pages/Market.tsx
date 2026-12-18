import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Handshake, Plus, Search } from 'lucide-react'
import clsx from 'clsx'
import { api } from '../lib/api'
import type { Listing, Page } from '../lib/types'
import { useAuth } from '../store/auth'
import { useThemes } from '../lib/queries'
import { useT } from '../i18n'
import { ListingCard } from '../components/ListingCard'
import { Empty } from '../components/Empty'
import { Seo } from '../components/Seo'

export default function Market() {
  const t = useT()
  const user = useAuth((s) => s.user)
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const kind = params.get('kind') ?? ''
  const condition = params.get('condition') ?? ''
  const theme = params.get('theme') ?? ''
  const set = params.get('set') ?? ''
  const sort = params.get('sort') ?? 'newest'
  const themes = useThemes()
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value); else next.delete(key)
    setParams(next, { replace: true })
  }
  const list = useInfiniteQuery({
    queryKey: ['listings', q, kind, condition, theme, set, sort],
    queryFn: ({ pageParam }) => api<Page<Listing>>('/market/listings', { query: { q, kind, condition, theme, set, sort, page: pageParam, size: 12 } }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.last ? undefined : last.page + 1),
  })
  const listings = list.data?.pages.flatMap((p) => p.content) ?? []

  return (
    <div className="mx-auto max-w-7xl px-6 pt-32">
      <Seo title={t('market.title')} description={t('market.text')} path="/market" />
      <div className="relative overflow-hidden rounded-[40px] bg-brick-red p-8 text-snow sm:p-12">
        <div className="studs absolute inset-0 opacity-25 invert" />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] opacity-75">{t('market.eyebrow')}</p>
          <h1 className="mt-3 font-display text-4xl font-black leading-tight sm:text-6xl">{t('market.title')}</h1>
          <p className="mt-4 text-lg opacity-85">{t('market.text')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={user ? '/market/sell' : '/register'} state={{ from: '/market/sell' }} className="btn-yellow"><Plus size={18} /> {t('market.sell')}</Link>
            {user && <Link to="/market/deals" className="btn rounded-full bg-white/15 text-snow ring-1 ring-white/25 hover:bg-white/25"><Handshake size={18} /> {t('market.myDeals')}</Link>}
          </div>
        </motion.div>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <label className="relative min-w-60 flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-black/35" />
          <input className="input pl-10" value={q} onChange={(e) => { setQ(e.target.value); update('q', e.target.value) }} placeholder={t('market.search')} aria-label={t('market.search')} />
        </label>
        <div className="inline-flex rounded-full bg-black/5 p-1" role="tablist" aria-label={t('market.kindLabel')}>
          {['', 'sale', 'trade'].map((k) => (
            <button key={k} role="tab" aria-selected={kind === k} onClick={() => update('kind', k)}
              className={clsx('rounded-full px-4 py-2 text-sm font-semibold transition', kind === k ? 'bg-ink text-white' : 'text-black/60 hover:text-ink')}>
              {t(k === 'sale' ? 'market.filter.sale' : k === 'trade' ? 'market.filter.trade' : 'market.filter.all')}
            </button>
          ))}
        </div>
        <select className="input w-auto" value={condition} onChange={(e) => update('condition', e.target.value)} aria-label={t('market.conditionLabel')}>
          <option value="">{t('market.anyCondition')}</option>
          {(['SEALED', 'COMPLETE', 'INCOMPLETE'] as const).map((c) => <option key={c} value={c}>{t(`market.condition.${c}`)}</option>)}
        </select>
        <select className="input w-auto" value={theme} onChange={(e) => update('theme', e.target.value)} aria-label={t('nav.themes')}>
          <option value="">{t('market.anyTheme')}</option>
          {themes.data?.map((th) => <option key={th.slug} value={th.slug}>{th.name}</option>)}
        </select>
        <select className="input w-auto" value={sort} onChange={(e) => update('sort', e.target.value)} aria-label={t('market.sortLabel')}>
          <option value="newest">{t('market.sort.newest')}</option>
          <option value="priceAsc">{t('market.sort.priceAsc')}</option>
          <option value="priceDesc">{t('market.sort.priceDesc')}</option>
        </select>
        {set && <button className="chip bg-ink py-2 text-white" onClick={() => update('set', '')}>{set} ✕</button>}
      </div>

      {list.isLoading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton aspect-[3/4] rounded-[28px]" />)}</div>
      ) : listings.length ? (
        <>
          <h2 className="sr-only">{t('common.results')}</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{listings.map((l, i) => <ListingCard key={l.id} listing={l} index={i} />)}</div>
          {list.hasNextPage && <div className="mt-10 text-center"><button className="btn-ghost" onClick={() => list.fetchNextPage()}>{t('common.showMore')}</button></div>}
        </>
      ) : (
        <Empty title={t('market.empty')} text={t('market.emptyText')} action={user ? <Link to="/market/sell" className="btn-primary"><Plus size={18} /> {t('market.sell')}</Link> : undefined} />
      )}
    </div>
  )
}
