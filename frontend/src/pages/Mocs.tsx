import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Plus, Search } from 'lucide-react'
import clsx from 'clsx'
import { api } from '../lib/api'
import type { MocCard, Page } from '../lib/types'
import { useAuth } from '../store/auth'
import { useT } from '../i18n'
import { MocCardView } from '../components/MocCard'
import { Empty } from '../components/Empty'
import { Seo } from '../components/Seo'

const SORTS = ['newest', 'popular', 'pieces'] as const

export default function Mocs() {
  const t = useT()
  const user = useAuth((s) => s.user)
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<(typeof SORTS)[number]>('newest')
  const list = useInfiniteQuery({
    queryKey: ['mocs', q, sort],
    queryFn: ({ pageParam }) => api<Page<MocCard>>('/mocs', { query: { q, sort, page: pageParam, size: 12 } }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.last ? undefined : last.page + 1),
  })
  const mocs = list.data?.pages.flatMap((p) => p.content) ?? []

  return (
    <div className="mx-auto max-w-7xl px-6 pt-32">
      <Seo title={t('moc.title')} description={t('moc.text')} path="/mocs" />
      <div className="relative overflow-hidden rounded-[40px] bg-brick-green p-8 text-snow sm:p-12">
        <div className="studs absolute inset-0 opacity-25 invert" />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] opacity-75">{t('moc.eyebrow')}</p>
          <h1 className="mt-3 font-display text-4xl font-black leading-tight sm:text-6xl">{t('moc.title')}</h1>
          <p className="mt-4 text-lg opacity-85">{t('moc.text')}</p>
          <Link to={user ? '/mocs/new' : '/register'} state={{ from: '/mocs/new' }} className="btn-yellow mt-8"><Plus size={18} /> {t('moc.create')}</Link>
        </motion.div>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <label className="relative min-w-60 flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-black/35" />
          <input className="input pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('moc.search')} aria-label={t('moc.search')} />
        </label>
        <div className="inline-flex rounded-full bg-black/5 p-1" role="tablist">
          {SORTS.map((s) => (
            <button key={s} role="tab" aria-selected={sort === s} onClick={() => setSort(s)}
              className={clsx('rounded-full px-4 py-2 text-sm font-semibold transition', sort === s ? 'bg-ink text-white' : 'text-black/60 hover:text-ink')}>
              {t(`moc.sort.${s}`)}
            </button>
          ))}
        </div>
      </div>

      {list.isLoading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton aspect-[4/5] rounded-[28px]" />)}</div>
      ) : mocs.length ? (
        <>
          <h2 className="sr-only">{t('common.results')}</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{mocs.map((m, i) => <MocCardView key={m.id} moc={m} index={i} />)}</div>
          {list.hasNextPage && (
            <div className="mt-10 text-center"><button className="btn-ghost" onClick={() => list.fetchNextPage()} disabled={list.isFetchingNextPage}>{t('common.showMore')}</button></div>
          )}
        </>
      ) : (
        <Empty title={t('moc.empty')} text={t('moc.emptyText')} action={user ? <Link to="/mocs/new" className="btn-primary"><Plus size={18} /> {t('moc.create')}</Link> : undefined} />
      )}
    </div>
  )
}
