import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Handshake, LoaderCircle, MapPin, MessageCircle, Repeat, ShoppingBag, Undo2 } from 'lucide-react'
import clsx from 'clsx'
import { api, ApiError, fileUrl } from '../lib/api'
import type { Deal, Listing } from '../lib/types'
import { formatDate, formatPrice } from '../lib/format'
import { useAuth } from '../store/auth'
import { useUi } from '../store/ui'
import { useT } from '../i18n'
import { Avatar } from '../components/Avatar'
import { Comments } from '../components/Comments'
import { SetImage } from '../components/SetImage'
import { conditionTone, SellerRating } from '../components/ListingCard'
import { Empty } from '../components/Empty'
import { Seo } from '../components/Seo'

export default function ListingPage() {
  const t = useT()
  const { id = '' } = useParams()
  const qc = useQueryClient()
  const user = useAuth((s) => s.user)
  const toast = useUi((s) => s.toast)
  const [mode, setMode] = useState<'BUY' | 'TRADE' | null>(null)
  const [message, setMessage] = useState('')
  const [price, setPrice] = useState('')
  const { data: l, isLoading, isError } = useQuery({ queryKey: ['listing', id], queryFn: () => api<Listing>(`/market/listings/${id}`) })

  const request = useMutation({
    mutationFn: () => api<Deal>(`/market/listings/${id}/deals`, { method: 'POST', body: { type: mode, message: message.trim() || null } }),
    onSuccess: () => { toast(t('market.requestSent')); setMode(null); setMessage(''); qc.invalidateQueries({ queryKey: ['market-me'] }) },
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })
  const update = useMutation({
    mutationFn: (body: { price?: number; status?: string }) => api<Listing>(`/market/listings/${id}`, { method: 'PATCH', body }),
    onSuccess: (data) => { qc.setQueryData(['listing', id], data); qc.invalidateQueries({ queryKey: ['listings'] }); toast(t('market.saved')) },
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })

  if (isLoading) return <div className="mx-auto max-w-7xl px-6 pt-32"><div className="skeleton h-[60vh] rounded-[40px]" /></div>
  if (isError || !l) return <div className="pt-32"><Seo title={t('market.notFound')} noindex /><Empty title={t('market.notFound')} action={<Link to="/market" className="btn-primary">{t('market.title')}</Link>} /></div>

  const canBuy = l.kind !== 'TRADE', canTrade = l.kind !== 'SALE'
  const open = l.status === 'ACTIVE'
  return (
    <div className="mx-auto max-w-7xl px-6 pt-28">
      <Seo title={t('market.listingTitle', { name: l.set.name })} description={`${t(`market.condition.${l.condition}`)} · ${l.price != null ? formatPrice(l.price) : t('market.kind.TRADE')} · ${l.description ?? l.set.name}`.slice(0, 160)}
        image={l.image ? fileUrl(l.image) : l.set.imageUrl} path={`/market/${l.id}`}
        jsonLd={l.price != null ? { '@context': 'https://schema.org', '@type': 'Product', name: l.set.name, sku: l.set.setNumber, image: l.set.imageUrl, brand: { '@type': 'Brand', name: 'LEGO' },
          offers: { '@type': 'Offer', price: l.price, priceCurrency: 'EUR', itemCondition: l.condition === 'SEALED' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition', availability: open ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut', seller: { '@type': 'Person', name: l.seller.name } } } : null} />
      <nav className="mb-6 text-sm text-black/60"><Link to="/market" className="hover:text-ink">{t('market.title')}</Link> / <span className="text-ink">{l.set.name}</span></nav>
      <div className="grid gap-10 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="grid aspect-square place-items-center overflow-hidden rounded-[40px] bg-[#f6f3ec] p-10">
          {l.image ? <img src={fileUrl(l.image)} alt={l.set.name} className="h-full w-full rounded-3xl object-cover" /> : <SetImage src={l.set.imageUrl} alt={l.set.name} className="h-full w-full" />}
        </motion.div>
        <div>
          <div className="flex flex-wrap gap-2">
            <span className={clsx('chip', conditionTone[l.condition])}>{t(`market.condition.${l.condition}`)}</span>
            <span className="chip bg-black/5">{t(`market.kind.${l.kind}`)}</span>
            {l.status !== 'ACTIVE' && <span className="chip bg-ink text-white">{t(`market.status.${l.status}`)}</span>}
          </div>
          <h1 className="mt-3 font-display text-4xl font-black leading-tight">{l.set.name}</h1>
          <p className="mt-1 text-black/60">{l.set.theme.name} · {l.set.setNumber} · {l.set.pieces} {t('moc.pieces').toLowerCase()}</p>
          <div className="mt-5 flex items-baseline gap-3">
            {l.price != null && <span className="font-display text-4xl font-black">{formatPrice(l.price)}</span>}
            <span className="text-sm text-black/60">{t('market.newPrice', { price: formatPrice(l.retailPrice) })}</span>
          </div>
          {l.wants && <p className="mt-3 flex items-start gap-2 rounded-2xl bg-brick-yellow/20 p-3 text-sm"><Repeat size={16} className="mt-0.5 shrink-0" /> {t('market.wants')}: <b>{l.wants}</b></p>}
          {l.description && <p className="mt-4 whitespace-pre-line leading-relaxed text-black/70">{l.description}</p>}
          <p className="mt-3 flex flex-wrap gap-4 text-sm text-black/60">{l.location && <span className="flex items-center gap-1"><MapPin size={14} /> {l.location}</span>}<span>{formatDate(l.createdAt)}</span></p>

          <div className="mt-6 flex items-center gap-3 rounded-[24px] bg-white p-4 ring-1 ring-black/5">
            <Avatar collector={l.seller} size={44} />
            <div className="min-w-0 flex-1">
              <Link to={`/market/sellers/${l.seller.handle}`} className="font-semibold hover:underline">{l.seller.name}</Link>
              <p className="text-sm"><SellerRating stats={l.sellerStats} /> <span className="text-black/60">· {t('market.sales', { count: l.sellerStats.sales })}</span></p>
            </div>
            {user && !l.mine && <Link to={`/messages?with=${l.seller.handle}`} className="btn-ghost py-2 text-sm"><MessageCircle size={16} /> {t('chat.write')}</Link>}
          </div>

          {l.mine ? (
            <div className="mt-6 rounded-[24px] bg-white p-5 ring-1 ring-black/5">
              <p className="font-semibold">{t('market.yourListing')}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {l.kind !== 'TRADE' && l.status !== 'SOLD' && (
                  <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (Number(price) >= 1) update.mutate({ price: Number(price) }) }}>
                    <input type="number" min={1} step="0.01" className="input w-32" placeholder={String(l.price ?? '')} value={price} onChange={(e) => setPrice(e.target.value)} aria-label={t('market.price')} />
                    <button className="btn-primary py-2">{t('market.changePrice')}</button>
                  </form>
                )}
                {l.status === 'ACTIVE' || l.status === 'RESERVED' ? <button className="btn-ghost py-2 text-brick-red" onClick={() => update.mutate({ status: 'WITHDRAWN' })}>{t('market.withdraw')}</button>
                  : l.status === 'WITHDRAWN' ? <button className="btn-ghost py-2" onClick={() => update.mutate({ status: 'ACTIVE' })}><Undo2 size={16} /> {t('market.relist')}</button> : null}
                <Link to="/market/deals" className="btn-ghost py-2"><Handshake size={16} /> {t('market.myDeals')}</Link>
              </div>
            </div>
          ) : open && (
            <div className="mt-6">
              {!user ? <Link to="/login" state={{ from: `/market/${l.id}` }} className="btn-yellow">{t('market.signInToBuy')}</Link> : mode ? (
                <form className="space-y-3 rounded-[24px] bg-white p-5 ring-1 ring-black/5" onSubmit={(e) => { e.preventDefault(); request.mutate() }}>
                  <p className="font-semibold">{mode === 'BUY' ? t('market.buyFor', { price: formatPrice(l.price ?? 0) }) : t('market.offerTrade')}</p>
                  <textarea className="input min-h-24" maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} required={mode === 'TRADE'}
                    placeholder={mode === 'BUY' ? t('market.buyNotePh') : t('market.tradePh')} />
                  <p className="text-xs text-black/60">{t('market.safety')}</p>
                  <div className="flex gap-2">
                    <button className="btn-primary" disabled={request.isPending}>{request.isPending && <LoaderCircle size={16} className="animate-spin" />} {t('market.sendRequest')}</button>
                    <button type="button" className="btn-ghost" onClick={() => setMode(null)}>{t('common.cancel')}</button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {canBuy && <button className="btn-yellow" onClick={() => setMode('BUY')}><ShoppingBag size={18} /> {t('market.buy')}</button>}
                  {canTrade && <button className="btn-ghost" onClick={() => setMode('TRADE')}><Repeat size={18} /> {t('market.trade')}</button>}
                </div>
              )}
            </div>
          )}
          <Link to={`/sets/${l.set.slug}`} className="mt-6 inline-block text-sm font-semibold underline">{t('market.newInShop')}</Link>
        </div>
      </div>
      <div className="mt-16 max-w-3xl"><Comments type="listing" id={l.id} /></div>
    </div>
  )
}
