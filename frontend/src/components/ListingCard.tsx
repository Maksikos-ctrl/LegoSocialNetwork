import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { MapPin, Repeat, Star } from 'lucide-react'
import clsx from 'clsx'
import { fileUrl } from '../lib/api'
import type { Listing, SellerStats } from '../lib/types'
import { formatPrice } from '../lib/format'
import { useT } from '../i18n'
import { Avatar } from './Avatar'
import { SetImage } from './SetImage'

export function SellerRating({ stats, className }: { stats: SellerStats; className?: string }) {
  const t = useT()
  if (!stats.reviews) return <span className={clsx('text-xs text-black/60', className)}>{t('market.newSeller')}</span>
  return (
    <span className={clsx('inline-flex items-center gap-1 text-xs font-semibold', className)} title={t('market.ratingTitle', { rating: stats.rating, count: stats.reviews })}>
      <Star size={13} className="fill-amber-400 text-amber-400" /> {stats.rating.toFixed(1)}
      <span className="font-normal text-black/60">({stats.reviews})</span>
    </span>
  )
}

export const conditionTone: Record<Listing['condition'], string> = {
  SEALED: 'bg-brick-green/15 text-green-800 dark:text-green-300',
  COMPLETE: 'bg-brick-blue/10 text-brick-blue',
  INCOMPLETE: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
}

export function ListingCard({ listing: l, index = 0 }: { listing: Listing; index?: number }) {
  const t = useT()
  const saving = l.price != null && l.retailPrice > l.price ? Math.round((1 - l.price / l.retailPrice) * 100) : 0
  return (
    <motion.article initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (index % 8) * 0.04 }}
      className="group overflow-hidden rounded-[28px] bg-white ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-xl">
      <Link to={`/market/${l.id}`} className="block">
        <div className="relative aspect-square bg-[#f6f3ec] p-6">
          {l.image ? <img src={fileUrl(l.image)} alt={l.set.name} loading="lazy" className="h-full w-full rounded-2xl object-cover" />
            : <SetImage src={l.set.imageUrl} alt={l.set.name} className="h-full w-full transition duration-500 group-hover:scale-105" />}
          <span className={clsx('chip absolute left-3 top-3', conditionTone[l.condition])}>{t(`market.condition.${l.condition}`)}</span>
          {l.status === 'RESERVED' && <span className="chip absolute right-3 top-3 bg-ink text-white">{t('market.status.RESERVED')}</span>}
        </div>
        <div className="p-4">
          <p className="text-xs text-black/60">{l.set.theme.name} · {l.set.setNumber}</p>
          <h3 className="line-clamp-1 font-semibold">{l.set.name}</h3>
          <div className="mt-2 flex items-baseline gap-2">
            {l.price != null ? <span className="font-display text-xl font-bold">{formatPrice(l.price)}</span> : <span className="flex items-center gap-1 font-display font-bold"><Repeat size={16} /> {t('market.kind.TRADE')}</span>}
            {saving > 0 && <span className="text-xs font-semibold text-brick-green">−{saving}% {t('market.vsNew')}</span>}
            {l.kind === 'SALE_OR_TRADE' && <span className="ml-auto text-xs text-black/60"><Repeat size={12} className="inline" /> {t('market.tradeToo')}</span>}
          </div>
          <div className="mt-3 flex items-center gap-2 border-t border-black/5 pt-3 text-sm">
            <Avatar collector={l.seller} size={24} />
            <span className="min-w-0 flex-1 truncate">{l.seller.name}</span>
            <SellerRating stats={l.sellerStats} />
          </div>
          {l.location && <p className="mt-1 flex items-center gap-1 text-xs text-black/60"><MapPin size={12} /> {l.location}</p>}
        </div>
      </Link>
    </motion.article>
  )
}
