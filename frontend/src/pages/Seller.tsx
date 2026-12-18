import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { MessageCircle, Star } from 'lucide-react'
import { api } from '../lib/api'
import type { SellerProfile } from '../lib/types'
import { formatDate } from '../lib/format'
import { useAuth } from '../store/auth'
import { useT } from '../i18n'
import { Avatar } from '../components/Avatar'
import { ListingCard, SellerRating } from '../components/ListingCard'
import { Empty } from '../components/Empty'
import { Seo } from '../components/Seo'

export default function Seller() {
  const t = useT()
  const { handle = '' } = useParams()
  const user = useAuth((s) => s.user)
  const { data, isLoading, isError } = useQuery({ queryKey: ['seller', handle], queryFn: () => api<SellerProfile>(`/market/sellers/${handle}`) })
  if (isLoading) return <div className="mx-auto max-w-7xl px-6 pt-32"><div className="skeleton h-64 rounded-[40px]" /></div>
  if (isError || !data) return <div className="pt-32"><Empty title={t('collector.notFound')} /></div>
  const s = data.stats
  return (
    <div className="mx-auto max-w-7xl px-6 pt-32">
      <Seo title={t('market.sellerTitle', { name: data.seller.name })} description={t('market.sellerMeta', { name: data.seller.name, rating: s.rating, count: s.reviews })} path={`/market/sellers/${handle}`} />
      <div className="flex flex-wrap items-center gap-6 rounded-[40px] bg-white p-8 ring-1 ring-black/5">
        <Avatar collector={data.seller} size={88} />
        <div className="flex-1">
          <h1 className="font-display text-3xl font-black">{data.seller.name}</h1>
          <Link to={`/u/${data.seller.handle}`} className="text-sm text-black/60 hover:underline">@{data.seller.handle}</Link>
          <p className="mt-2"><SellerRating stats={s} className="text-base" /></p>
        </div>
        <dl className="flex gap-8 text-center">
          <div><dd className="font-display text-3xl font-black">{s.reviews ? s.rating.toFixed(1) : '–'}</dd><dt className="text-sm text-black/60">{t('market.rating')}</dt></div>
          <div><dd className="font-display text-3xl font-black">{s.sales}</dd><dt className="text-sm text-black/60">{t('market.salesLabel')}</dt></div>
        </dl>
        {user && user.handle !== data.seller.handle && <Link to={`/messages?with=${data.seller.handle}`} className="btn-primary"><MessageCircle size={18} /> {t('chat.write')}</Link>}
      </div>
      <h2 className="mt-12 font-display text-2xl font-bold">{t('market.onSale')}</h2>
      {data.listings.length ? <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{data.listings.map((l, i) => <ListingCard key={l.id} listing={l} index={i} />)}</div>
        : <p className="mt-3 text-black/60">{t('market.noListings')}</p>}
      <h2 className="mt-12 font-display text-2xl font-bold">{t('market.reviews')}</h2>
      {data.reviews.length ? (
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {data.reviews.map((r, i) => (
            <li key={i} className="rounded-[24px] bg-white p-5 ring-1 ring-black/5">
              <div className="flex items-center gap-3">
                <Avatar collector={r.buyer} size={32} />
                <span className="flex-1 text-sm"><b>{r.buyer.name}</b> · {r.setName}</span>
                <span className="flex" aria-label={t('common.rating', { value: r.rating })}>{Array.from({ length: 5 }, (_, n) => <Star key={n} size={14} className={n < r.rating ? 'fill-amber-400 text-amber-400' : 'text-black/15'} />)}</span>
              </div>
              {r.review && <p className="mt-3 text-sm text-black/70">{r.review}</p>}
              <p className="mt-2 text-xs text-black/60">{formatDate(r.at)}</p>
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-black/60">{t('market.noReviews')}</p>}
    </div>
  )
}
