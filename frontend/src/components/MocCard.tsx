import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Heart, MessageSquare, Puzzle } from 'lucide-react'
import { fileUrl } from '../lib/api'
import type { MocCard as Moc } from '../lib/types'
import { formatNumber, formatPrice } from '../lib/format'
import { useT } from '../i18n'
import { Avatar } from './Avatar'
import { MocMosaic } from './Mosaic'

export function MocCover({ moc, className }: { moc: Pick<Moc, 'image' | 'palette' | 'id' | 'title'>; className?: string }) {
  return moc.image
    ? <img src={fileUrl(moc.image)} alt={moc.title} loading="lazy" decoding="async" className={className + ' object-cover'} />
    : <MocMosaic palette={moc.palette} seed={moc.id} className={className} />
}

export function MocCardView({ moc, index = 0 }: { moc: Moc; index?: number }) {
  const t = useT()
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (index % 8) * 0.04 }}
      className="group overflow-hidden rounded-[28px] bg-white ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-xl"
    >
      <Link to={`/mocs/${moc.slug}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-[#f6f3ec]">
          <MocCover moc={moc} className="h-full w-full transition duration-500 group-hover:scale-105" />
          <span className="chip absolute left-3 top-3 bg-white/90 text-ink shadow">{t(`moc.difficulty.${moc.difficulty}`)}</span>
        </div>
        <div className="p-4">
          <h3 className="line-clamp-1 font-display text-lg font-bold">{moc.title}</h3>
          <div className="mt-2 flex items-center gap-2 text-sm text-black/60">
            <Avatar collector={moc.author} size={22} />
            <span className="truncate">{moc.author.name}</span>
          </div>
          <div className="mt-3 flex items-center gap-3 text-xs font-semibold text-black/60">
            <span className="flex items-center gap-1"><Puzzle size={14} /> {formatNumber(moc.pieces)}</span>
            <span className="flex items-center gap-1"><Heart size={14} /> {moc.likeCount}</span>
            <span className="flex items-center gap-1"><MessageSquare size={14} /> {moc.comments}</span>
            <span className="ml-auto font-display text-sm text-ink">{formatPrice(moc.partsPrice)}</span>
          </div>
        </div>
      </Link>
    </motion.article>
  )
}
