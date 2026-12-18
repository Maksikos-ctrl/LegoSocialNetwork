import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { ChevronDown, LoaderCircle, SlidersHorizontal, X } from 'lucide-react'
import clsx from 'clsx'
import { api } from '../lib/api'
import type { Page, SetCard as SetCardType } from '../lib/types'
import { useFacets } from '../lib/queries'
import { formatNumber, formatPrice } from '../lib/format'
import { useT } from '../i18n'
import { SetCard, SetCardSkeleton } from '../components/SetCard'
import { Empty } from '../components/Empty'
import { Seo } from '../components/Seo'

export default function Catalog() {
  const t = useT()
  const price = (v: number) => formatPrice(v).replace(/[.,]00(?=\D*$)/, '')
  const SORTS = [
    { value: 'popular', label: t('catalog.sort.popular') },
    { value: 'newest', label: t('catalog.sort.newest') },
    { value: 'price-asc', label: t('catalog.sort.priceAsc') },
    { value: 'price-desc', label: t('catalog.sort.priceDesc') },
    { value: 'rating', label: t('catalog.sort.rating') },
    { value: 'pieces', label: t('catalog.sort.pieces') },
  ]
  const PRICE_RANGES = [
    { label: t('catalog.priceUnder', { max: price(50) }), min: undefined, max: 50 },
    { label: `${price(50)} – ${price(150)}`, min: 50, max: 150 },
    { label: `${price(150)} – ${price(400)}`, min: 150, max: 400 },
    { label: t('catalog.priceOver', { min: price(400) }), min: 400, max: undefined },
  ]
  const PIECE_RANGES = [
    { label: t('catalog.piecesUnder', { max: formatNumber(1000) }), min: undefined, max: 1000 },
    { label: `${formatNumber(1000)} – ${formatNumber(3000)}`, min: 1000, max: 3000 },
    { label: `${formatNumber(3000)} – ${formatNumber(5000)}`, min: 3000, max: 5000 },
    { label: `${formatNumber(5000)}+`, min: 5000, max: undefined },
  ]
  const AGES = [
    { label: t('catalog.ageKids'), value: 9 },
    { label: t('catalog.ageTeens'), value: 14 },
    { label: t('catalog.ageAdults'), value: undefined },
  ]
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const { data: facets } = useFacets()

  const filters = useMemo(
    () => ({
      q: params.get('q') ?? undefined,
      theme: params.getAll('theme'),
      minPrice: params.get('minPrice') ?? undefined,
      maxPrice: params.get('maxPrice') ?? undefined,
      minPieces: params.get('minPieces') ?? undefined,
      maxPieces: params.get('maxPieces') ?? undefined,
      age: params.get('age') ?? undefined,
      onSale: params.get('onSale') === 'true' || undefined,
      inStock: params.get('inStock') === 'true' || undefined,
      sort: params.get('sort') ?? 'popular',
    }),
    [params],
  )

  const query = useInfiniteQuery({
    queryKey: ['sets', filters],
    queryFn: ({ pageParam }) => api<Page<SetCardType>>('/sets', { query: { ...filters, page: pageParam, size: 12 } }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.last ? undefined : last.page + 1),
  })

  const sets = query.data?.pages.flatMap((p) => p.content) ?? []
  const total = query.data?.pages[0]?.totalElements ?? 0

  const update = (patch: Record<string, string | string[] | undefined>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      next.delete(k)
      if (Array.isArray(v)) v.forEach((x) => next.append(k, x))
      else if (v !== undefined && v !== '') next.set(k, v)
    }
    setParams(next, { replace: true })
  }

  const toggleTheme = (slug: string) =>
    update({ theme: filters.theme.includes(slug) ? filters.theme.filter((t) => t !== slug) : [...filters.theme, slug] })

  const activeChips = [
    ...filters.theme.map((slug) => ({
      key: `t-${slug}`,
      label: facets?.themes.find((th) => th.slug === slug)?.name ?? slug,
      clear: () => toggleTheme(slug),
    })),
    filters.q && { key: 'q', label: `«${filters.q}»`, clear: () => update({ q: undefined }) },
    (filters.minPrice || filters.maxPrice) && {
      key: 'price',
      label: `${price(Number(filters.minPrice ?? 0))} – ${filters.maxPrice ? price(Number(filters.maxPrice)) : '∞'}`,
      clear: () => update({ minPrice: undefined, maxPrice: undefined }),
    },
    (filters.minPieces || filters.maxPieces) && {
      key: 'pieces',
      label: t('catalog.chipPieces', { min: filters.minPieces ?? 0, max: filters.maxPieces ?? '∞' }),
      clear: () => update({ minPieces: undefined, maxPieces: undefined }),
    },
    filters.age && { key: 'age', label: t('catalog.chipAge', { age: filters.age }), clear: () => update({ age: undefined }) },
    filters.onSale && { key: 'sale', label: t('catalog.chipOnSale'), clear: () => update({ onSale: undefined }) },
    filters.inStock && { key: 'stock', label: t('catalog.chipInStock'), clear: () => update({ inStock: undefined }) },
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[]

  useEffect(() => {
    document.body.style.overflow = filtersOpen ? 'hidden' : ''
  }, [filtersOpen])

  const filterPanel = (
    <div className="space-y-8">
      <FilterGroup title={t('catalog.themes')}>
        <div className="flex flex-wrap gap-2">
          {facets?.themes.map((t) => {
            const active = filters.theme.includes(t.slug)
            return (
              <motion.button
                key={t.slug}
                whileTap={{ scale: 0.92 }}
                onClick={() => toggleTheme(t.slug)}
                className={clsx(
                  'flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition',
                  active ? 'bg-ink text-white ring-ink' : 'bg-white ring-black/10 hover:ring-black/30',
                )}
              >
                <span className="size-2.5 rounded-full" style={{ background: t.color }} />
                {t.name}
                <span className={active ? 'text-white/60' : 'text-black/35'}>{t.setCount}</span>
              </motion.button>
            )
          })}
        </div>
      </FilterGroup>
      <FilterGroup title={t('catalog.price')}>
        <RangeButtons
          ranges={PRICE_RANGES}
          isActive={(r) => String(r.min ?? '') === (filters.minPrice ?? '') && String(r.max ?? '') === (filters.maxPrice ?? '')}
          onPick={(r, active) => update(active ? { minPrice: undefined, maxPrice: undefined } : { minPrice: r.min?.toString(), maxPrice: r.max?.toString() })}
        />
      </FilterGroup>
      <FilterGroup title={t('catalog.pieces')}>
        <RangeButtons
          ranges={PIECE_RANGES}
          isActive={(r) => String(r.min ?? '') === (filters.minPieces ?? '') && String(r.max ?? '') === (filters.maxPieces ?? '')}
          onPick={(r, active) => update(active ? { minPieces: undefined, maxPieces: undefined } : { minPieces: r.min?.toString(), maxPieces: r.max?.toString() })}
        />
      </FilterGroup>
      <FilterGroup title={t('catalog.age')}>
        <div className="flex flex-col gap-2">
          {AGES.map((a) => {
            const active = (filters.age ?? '') === String(a.value ?? '')
            return (
              <label key={a.label} className="flex cursor-pointer items-center gap-3 text-sm">
                <input type="radio" name="age" checked={active} onChange={() => update({ age: a.value?.toString() })} className="size-4 accent-ink" />
                {a.label}
              </label>
            )
          })}
        </div>
      </FilterGroup>
      <FilterGroup title={t('catalog.more')}>
        <Toggle label={t('catalog.onSaleOnly')} checked={!!filters.onSale} onChange={(v) => update({ onSale: v ? 'true' : undefined })} />
        <Toggle label={t('catalog.inStockOnly')} checked={!!filters.inStock} onChange={(v) => update({ inStock: v ? 'true' : undefined })} />
      </FilterGroup>
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl px-6 pt-32">
      <Seo title={t('nav.catalog')} description={t('seo.catalog')} path="/catalog" />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-5xl font-black tracking-tight sm:text-6xl">{t('catalog.title')}</h1>
        <p className="mt-3 text-black/60">
          {query.isLoading ? t('catalog.loading') : t('common.sets', { count: total })}
        </p>
      </motion.div>

      <div className="sticky top-20 z-30 -mx-2 mt-8 flex flex-wrap items-center gap-2 rounded-full bg-paper/80 px-2 py-2 backdrop-blur-lg">
        <button onClick={() => setFiltersOpen(true)} className="btn-ghost px-4 py-2 lg:hidden">
          <SlidersHorizontal size={16} /> {t('catalog.filters')}
        </button>
        <LayoutGroup>
          <AnimatePresence>
            {activeChips.map((c) => (
              <motion.button
                layout
                key={c.key}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={c.clear}
                className="chip bg-brick-yellow py-2 pl-3 pr-2 text-sm"
              >
                {c.label} <X size={14} />
              </motion.button>
            ))}
          </AnimatePresence>
          {activeChips.length > 1 && (
            <motion.button layout onClick={() => setParams({}, { replace: true })} className="px-2 text-sm font-medium text-black/60 underline-offset-4 hover:underline">
              {t('catalog.clearAll')}
            </motion.button>
          )}
        </LayoutGroup>
        <label className="relative ml-auto">
          <select
            aria-label={t('market.sortLabel')}
            value={filters.sort}
            onChange={(e) => update({ sort: e.target.value })}
            className="appearance-none rounded-full bg-white py-2 pl-4 pr-10 text-sm font-medium ring-1 ring-black/10 outline-none"
          >
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
        </label>
      </div>

      <div className="mt-6 grid gap-10 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-40">{filterPanel}</div>
        </aside>

        <div>
          <h2 className="sr-only">{t('common.results')}</h2>
          {query.isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => <SetCardSkeleton key={i} />)}
            </div>
          ) : query.isError ? (
            <Empty title={t('catalog.errorTitle')} text={t('catalog.errorText')} action={<button className="btn-primary" onClick={() => query.refetch()}>{t('common.retry')}</button>} />
          ) : sets.length === 0 ? (
            <Empty title={t('catalog.emptyTitle')} text={t('catalog.emptyText')} action={<button className="btn-primary" onClick={() => setParams({})}>{t('catalog.clearFilters')}</button>} />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {sets.map((s, i) => <SetCard key={s.id} set={s} index={i} />)}
              </div>
              {query.hasNextPage && (
                <div className="mt-12 flex justify-center">
                  <button className="btn-primary px-10" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
                    {query.isFetchingNextPage ? <LoaderCircle className="animate-spin" size={18} /> : null}
                    {t('catalog.loadMore')}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <AnimatePresence>
        {filtersOpen && (
          <>
            <motion.div className="fixed inset-0 z-[70] bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setFiltersOpen(false)} />
            <motion.div
              className="fixed inset-x-0 bottom-0 z-[71] max-h-[85vh] overflow-y-auto rounded-t-[32px] bg-paper p-6"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 32 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => info.offset.y > 120 && setFiltersOpen(false)}
            >
              <div className="mx-auto mb-6 h-1.5 w-12 rounded-full bg-black/15" />
              {filterPanel}
              <button className="btn-primary mt-8 w-full" onClick={() => setFiltersOpen(false)}>
                {t('catalog.show', { count: total })}
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 font-display text-sm font-bold uppercase tracking-wider">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  )
}

type Range = { label: string; min?: number; max?: number }

function RangeButtons({ ranges, isActive, onPick }: { ranges: Range[]; isActive: (r: Range) => boolean; onPick: (r: Range, active: boolean) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {ranges.map((r) => {
        const active = isActive(r)
        return (
          <button
            key={r.label}
            onClick={() => onPick(r, active)}
            className={clsx('rounded-2xl px-3 py-2.5 text-sm font-medium ring-1 transition', active ? 'bg-ink text-white ring-ink' : 'bg-white ring-black/10 hover:ring-black/30')}
          >
            {r.label}
          </button>
        )
      })}
    </div>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="flex w-full items-center justify-between text-sm" role="switch" aria-checked={checked}>
      {label}
      <span className={clsx('flex h-7 w-12 items-center rounded-full p-1 transition-colors', checked ? 'bg-brick-green' : 'bg-black/15')}>
        <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 30 }} className={clsx('size-5 rounded-full bg-white shadow', checked && 'ml-auto')} />
      </span>
    </button>
  )
}
