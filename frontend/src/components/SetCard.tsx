import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import { Heart, Plus, Puzzle, Scale } from 'lucide-react'
import clsx from 'clsx'
import type { SetCard as SetCardType } from '../lib/types'
import { formatNumber } from '../lib/format'
import { useWishlist } from '../store/wishlist'
import { useCompare, MAX_COMPARE } from '../store/compare'
import { useUi } from '../store/ui'
import { SetImage } from './SetImage'
import { Price } from './Price'
import { Stars } from './Stars'
import { useAddToCart } from './useAddToCart'
import { useT } from '../i18n'

export function SetCard({ set, index = 0 }: { set: SetCardType; index?: number }) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLDivElement>(null)
  const addToCart = useAddToCart()
  const liked = useWishlist((s) => s.items.some((i) => i.id === set.id))
  const toggleWish = useWishlist((s) => s.toggle)
  const comparing = useCompare((s) => s.items.some((i) => i.id === set.id))
  const toggleCompare = useCompare((s) => s.toggle)
  const toast = useUi((s) => s.toast)

  // 3D tilt following the pointer
  const mx = useMotionValue(0.5)
  const my = useMotionValue(0.5)
  const rotateX = useSpring(useTransform(my, [0, 1], [7, -7]), { stiffness: 200, damping: 20 })
  const rotateY = useSpring(useTransform(mx, [0, 1], [-7, 7]), { stiffness: 200, damping: 20 })
  const glare = useTransform(mx, (x) => `radial-gradient(circle at ${x * 100}% 0%, rgba(255,255,255,.55), transparent 55%)`)

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay: (index % 4) * 0.07, ease: [0.22, 1, 0.36, 1] }}
      style={{ perspective: 900 }}
      onPointerMove={(e) => {
        const r = ref.current!.getBoundingClientRect()
        mx.set((e.clientX - r.left) / r.width)
        my.set((e.clientY - r.top) / r.height)
      }}
      onPointerLeave={() => {
        mx.set(0.5)
        my.set(0.5)
      }}
    >
      <motion.article
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="group relative flex h-full flex-col overflow-hidden rounded-[28px] bg-white ring-1 ring-black/5 shadow-sm transition-shadow hover:shadow-2xl hover:shadow-black/10"
      >
        <Link to={`/sets/${set.slug}`} className="absolute inset-0 z-10" aria-label={set.name} />

        <div
          className="keep-palette relative aspect-[4/3] overflow-hidden"
          style={{ background: `radial-gradient(circle at 50% 60%, ${set.theme.color}33, transparent 70%), #f6f3ec` }}
        >
          <motion.div
            className="pointer-events-none absolute inset-0 z-[1] opacity-0 transition-opacity group-hover:opacity-100"
            style={{ background: glare }}
          />
          <div ref={imgRef} className="h-full w-full p-6 transition-transform duration-500 ease-out group-hover:scale-110" style={{ transform: 'translateZ(40px)' }}>
            <SetImage src={set.imageUrl} alt={set.name} color={set.theme.color} className="h-full w-full" />
          </div>

          <div className="absolute left-3 top-3 z-[2] flex flex-wrap gap-1.5">
            {set.discountPercent > 0 && <span className="chip bg-brick-red text-white">−{set.discountPercent}%</span>}
            {set.isNew && <span className="chip bg-brick-yellow text-ink">{t('common.new')}</span>}
            {set.exclusive && <span className="chip bg-ink text-white">{t('common.exclusive')}</span>}
          </div>

          <button
            type="button"
            onClick={() => toggleWish(set)}
            className="absolute right-3 top-3 z-20 grid size-10 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-110 active:scale-90"
            aria-label={liked ? t('common.removeFromWishlist') : t('common.addToWishlist')}
          >
            <motion.span key={String(liked)} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>
              <Heart size={18} className={clsx(liked ? 'fill-brick-red text-brick-red' : 'text-ink')} />
            </motion.span>
          </button>
          <button
            type="button"
            onClick={() => { if (!toggleCompare(set)) toast(t('compare.full', { max: MAX_COMPARE }), 'error') }}
            className={clsx(
              'absolute right-3 top-15 z-20 grid size-10 place-items-center rounded-full shadow-sm backdrop-blur transition hover:scale-110 active:scale-90',
              comparing ? 'bg-ink text-white' : 'bg-white/90 text-ink sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100',
            )}
            aria-pressed={comparing}
            aria-label={comparing ? t('compare.removeShort') : t('compare.addShort')}
            title={comparing ? t('compare.removeShort') : t('compare.addShort')}
          >
            <Scale size={17} />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-2 p-5">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-black/45">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: set.theme.color }} />
              {set.theme.name}
            </span>
            <span>#{set.setNumber.replace(/-1$/, '')}</span>
          </div>
          <h3 className="font-display text-[15px] font-semibold leading-snug">{set.name}</h3>
          <div className="flex items-center gap-3 text-xs text-black/50">
            <span className="flex items-center gap-1"><Puzzle size={13} /> {formatNumber(set.pieces)}</span>
            <span>{set.ageMin}+</span>
            {set.reviewCount > 0 && (
              <span className="flex items-center gap-1"><Stars value={set.rating} size={12} /> {set.reviewCount}</span>
            )}
          </div>
          <div className="mt-auto flex items-end justify-between pt-3">
            <div>
              <Price price={set.price} oldPrice={set.oldPrice} />
              <span className={clsx('text-xs', set.stock > 5 ? 'text-brick-green' : set.stock > 0 ? 'text-amber-600' : 'text-black/40')}>
                {set.stock > 5 ? t('common.inStock') : set.stock > 0 ? t('common.onlyLeft', { count: set.stock }) : t('common.outOfStock')}
              </span>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.85, rotate: -8 }}
              disabled={set.stock <= 0}
              onClick={() => addToCart(set, imgRef.current)}
              className="relative z-20 grid size-12 place-items-center rounded-2xl bg-brick-yellow text-ink shadow-[0_4px_0_0_#c9a800] transition hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#c9a800] disabled:opacity-40"
              aria-label={t('common.addToCart')}
            >
              <Plus size={22} strokeWidth={2.6} />
            </motion.button>
          </div>
        </div>
      </motion.article>
    </motion.div>
  )
}

export function SetCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[28px] bg-white ring-1 ring-black/5">
      <div className="skeleton aspect-[4/3] rounded-none" />
      <div className="space-y-3 p-5">
        <div className="skeleton h-3 w-1/3" />
        <div className="skeleton h-4 w-3/4" />
        <div className="skeleton h-6 w-1/2" />
      </div>
    </div>
  )
}
