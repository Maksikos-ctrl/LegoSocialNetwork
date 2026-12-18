import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MessageCircle, Plus, Star } from 'lucide-react'
import clsx from 'clsx'
import { api, ApiError } from '../lib/api'
import type { Deal, MyMarket } from '../lib/types'
import { formatDate, formatPrice } from '../lib/format'
import { useUi } from '../store/ui'
import { useT } from '../i18n'
import { Avatar } from '../components/Avatar'
import { ListingCard } from '../components/ListingCard'
import { SetImage } from '../components/SetImage'
import { Empty } from '../components/Empty'
import { Seo } from '../components/Seo'

const tone: Record<Deal['status'], string> = {
  REQUESTED: 'bg-brick-yellow/30 text-ink', ACCEPTED: 'bg-brick-blue/10 text-brick-blue', COMPLETED: 'bg-brick-green/15 text-green-800 dark:text-green-300',
  DECLINED: 'bg-black/5 text-black/60', CANCELLED: 'bg-black/5 text-black/60',
}

function ReviewForm({ deal }: { deal: Deal }) {
  const t = useT()
  const qc = useQueryClient()
  const toast = useUi((s) => s.toast)
  const [rating, setRating] = useState(5)
  const [text, setText] = useState('')
  const send = useMutation({
    mutationFn: () => api<Deal>(`/market/deals/${deal.id}/review`, { method: 'POST', body: { rating, review: text.trim() || null } }),
    onSuccess: () => { toast(t('market.reviewThanks')); qc.invalidateQueries({ queryKey: ['market-me'] }) },
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })
  return (
    <form className="mt-3 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); send.mutate() }}>
      <span className="flex" role="radiogroup" aria-label={t('market.rateSeller')}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} role="radio" aria-checked={rating === n} onClick={() => setRating(n)} aria-label={String(n)}>
            <Star size={22} className={clsx(n <= rating ? 'fill-amber-400 text-amber-400' : 'text-black/20')} />
          </button>
        ))}
      </span>
      <input className="input flex-1 py-2" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('market.reviewPh')} />
      <button className="btn-primary py-2" disabled={send.isPending}>{t('market.rateSeller')}</button>
    </form>
  )
}

function DealRow({ deal }: { deal: Deal }) {
  const t = useT()
  const qc = useQueryClient()
  const toast = useUi((s) => s.toast)
  const act = useMutation({
    mutationFn: (action: string) => api<Deal>(`/market/deals/${deal.id}/${action}`, { method: 'POST' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['market-me'] }); qc.invalidateQueries({ queryKey: ['listings'] }) },
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })
  const other = deal.iAmSeller ? deal.buyer : deal.seller
  return (
    <li className="rounded-[24px] bg-white p-4 ring-1 ring-black/5">
      <div className="flex flex-wrap items-center gap-4">
        <Link to={`/market/${deal.listingId}`} className="size-16 shrink-0 rounded-2xl bg-[#f6f3ec] p-1.5"><SetImage src={deal.imageUrl} alt={deal.setName} className="h-full w-full" /></Link>
        <div className="min-w-0 flex-1">
          <Link to={`/market/${deal.listingId}`} className="font-semibold hover:underline">{deal.setName}</Link>
          <p className="flex items-center gap-1.5 text-sm text-black/60">
            {deal.iAmSeller ? t('market.buyer') : t('market.seller')}: <Avatar collector={other} size={18} /> {other.name} · {formatDate(deal.createdAt)}
          </p>
          <p className="text-sm">{deal.type === 'BUY' ? formatPrice(deal.price ?? 0) : t('market.kind.TRADE')}{deal.message && <span className="text-black/60"> · “{deal.message}”</span>}</p>
        </div>
        <span className={clsx('chip', tone[deal.status])}>{t(`market.deal.${deal.status}`)}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {deal.iAmSeller && deal.status === 'REQUESTED' && <>
          <button className="btn-primary py-2 text-sm" onClick={() => act.mutate('accept')}>{t('market.accept')}</button>
          <button className="btn-ghost py-2 text-sm" onClick={() => act.mutate('decline')}>{t('market.decline')}</button>
        </>}
        {!deal.iAmSeller && deal.status === 'ACCEPTED' && <button className="btn-primary py-2 text-sm" onClick={() => act.mutate('complete')}>{t('market.received')}</button>}
        {(deal.status === 'REQUESTED' || deal.status === 'ACCEPTED') && <button className="btn-ghost py-2 text-sm" onClick={() => act.mutate('cancel')}>{t('market.cancelDeal')}</button>}
        {deal.status !== 'DECLINED' && deal.status !== 'CANCELLED' && <Link to={`/messages?with=${other.handle}`} className="btn-ghost py-2 text-sm"><MessageCircle size={16} /> {t('chat.write')}</Link>}
      </div>
      {!deal.iAmSeller && deal.status === 'COMPLETED' && (deal.rating ? (
        <p className="mt-3 flex items-center gap-1 text-sm text-black/60">{t('market.yourRating')}: {Array.from({ length: deal.rating }, (_, i) => <Star key={i} size={14} className="fill-amber-400 text-amber-400" />)}</p>
      ) : <ReviewForm deal={deal} />)}
    </li>
  )
}

export default function MarketDeals() {
  const t = useT()
  const [tab, setTab] = useState<'deals' | 'listings'>('deals')
  const { data, isLoading } = useQuery({ queryKey: ['market-me'], queryFn: () => api<MyMarket>('/market/me') })
  return (
    <div className="mx-auto max-w-5xl px-6 pt-32">
      <Seo title={t('market.myDeals')} noindex />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl font-black">{t('market.myDeals')}</h1>
        <Link to="/market/sell" className="btn-yellow"><Plus size={18} /> {t('market.sell')}</Link>
      </div>
      <div className="mt-6 inline-flex rounded-full bg-black/5 p-1" role="tablist">
        {(['deals', 'listings'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={clsx('rounded-full px-5 py-2 text-sm font-semibold transition', tab === k ? 'bg-ink text-white' : 'text-black/60')}>
            {t(k === 'deals' ? 'market.tabDeals' : 'market.tabListings')} {k === 'deals' ? data?.deals.length ?? '' : data?.listings.length ?? ''}
          </button>
        ))}
      </div>
      {isLoading ? <div className="skeleton mt-6 h-64 rounded-[28px]" /> : tab === 'deals' ? (
        data?.deals.length ? <ul className="mt-6 space-y-3">{data.deals.map((d) => <DealRow key={d.id} deal={d} />)}</ul>
          : <Empty title={t('market.noDeals')} text={t('market.noDealsText')} action={<Link to="/market" className="btn-primary">{t('market.title')}</Link>} />
      ) : data?.listings.length ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.listings.map((l, i) => <ListingCard key={l.id} listing={l} index={i} />)}</div>
      ) : <Empty title={t('market.noListings')} action={<Link to="/market/sell" className="btn-primary">{t('market.sell')}</Link>} />}
    </div>
  )
}
