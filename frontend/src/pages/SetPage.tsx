import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react'
import { ArrowLeft, Baby, Boxes, Calendar, Camera, Check, Heart, Scale, Share2, Sparkles, Puzzle, ShieldCheck, ShoppingBag, Star, Truck, Users } from 'lucide-react'
import clsx from 'clsx'
import { api, ApiError } from '../lib/api'
import { useOwned, useSet, useShopConfig } from '../lib/queries'
import { useRefreshMe } from '../lib/useMe'
import { useCompare, MAX_COMPARE } from '../store/compare'
import { Composer, PostGrid } from '../components/Community'
import type { Page, Review, SetCard as SetCardType } from '../lib/types'
import { formatDate, formatNumber, formatPrice } from '../lib/format'
import { useRecent } from '../store/recent'
import { SetImage } from '../components/SetImage'
import { Price } from '../components/Price'
import { Stars } from '../components/Stars'
import { QuantityStepper } from '../components/QuantityStepper'
import { SetCard } from '../components/SetCard'
import { SectionTitle } from '../components/Reveal'
import { Empty } from '../components/Empty'
import { useAddToCart } from '../components/useAddToCart'
import { useWishlist } from '../store/wishlist'
import { useAuth } from '../store/auth'
import { useUi } from '../store/ui'
import { useT } from '../i18n'
import { Seo, siteUrl } from '../components/Seo'
import { MocCardView } from '../components/MocCard'
import type { MocCard } from '../lib/types'

export default function SetPage() {
  const t = useT()
  const { slug = '' } = useParams()
  const { data, isLoading, isError } = useSet(slug)
  const [qty, setQty] = useState(1)
  const imgRef = useRef<HTMLDivElement>(null)
  const addToCart = useAddToCart()
  const liked = useWishlist((s) => (data ? s.items.some((i) => i.id === data.set.id) : false))
  const toggleWish = useWishlist((s) => s.toggle)
  const pushRecent = useRecent((s) => s.push)
  const toast = useUi((s) => s.toast)
  const comparing = useCompare((s) => (data ? s.items.some((i) => i.id === data.set.id) : false))
  const toggleCompare = useCompare((s) => s.toggle)
  const points = useShopConfig().data?.loyalty

  useEffect(() => {
    if (data) {
      pushRecent(data.set)
    }
  }, [data, pushRecent])

  const share = async () => {
    const url = window.location.href
    if (navigator.share) {
      try { await navigator.share({ title: data?.set.name, url }) } catch { /* cancelled */ }
      return
    }
    try { await navigator.clipboard.writeText(url) } catch { /* unavailable */ }
    toast(t('set.linkCopied'))
  }

  // magnifier: image follows the cursor while zoomed
  const [zoom, setZoom] = useState(false)
  const ox = useSpring(useMotionValue(0.5), { stiffness: 300, damping: 30 })
  const oy = useSpring(useMotionValue(0.5), { stiffness: 300, damping: 30 })

  if (isLoading) {
    return (
      <div className="mx-auto grid max-w-7xl gap-12 px-6 pt-32 lg:grid-cols-2">
        <div className="skeleton aspect-square" />
        <div className="space-y-4">
          <div className="skeleton h-6 w-32" />
          <div className="skeleton h-12 w-3/4" />
          <div className="skeleton h-24 w-full" />
        </div>
      </div>
    )
  }
  if (isError || !data) {
    return <div className="pt-32"><Empty title={t('set.notFound')} text={t('set.notFoundText')} action={<Link to="/catalog" className="btn-primary">{t('common.browseCatalog')}</Link>} /></div>
  }

  const { set, description, related } = data
  const specs = [
    { icon: Puzzle, label: t('set.pieces'), value: formatNumber(set.pieces) },
    { icon: Users, label: t('set.minifigs'), value: set.minifigs || '—' },
    { icon: Baby, label: t('set.age'), value: `${set.ageMin}+` },
    { icon: Calendar, label: t('set.released'), value: set.releaseYear },
  ]

  return (
    <div className="pt-28">
      <div className="mx-auto max-w-7xl px-6">
        <Link to="/catalog" className="inline-flex items-center gap-2 text-sm font-medium text-black/60 hover:text-ink">
          <ArrowLeft size={16} /> {t('nav.catalog')}
        </Link>

        <div className="mt-6 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="keep-palette relative aspect-square cursor-zoom-in overflow-hidden rounded-[40px] lg:sticky lg:top-28 lg:self-start"
            style={{ background: `radial-gradient(circle at 50% 55%, ${set.theme.color}44, transparent 65%), #f1ede4` }}
            onPointerEnter={() => setZoom(true)}
            onPointerLeave={() => { setZoom(false); ox.set(0.5); oy.set(0.5) }}
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect()
              ox.set((e.clientX - r.left) / r.width)
              oy.set((e.clientY - r.top) / r.height)
            }}
          >
            <div className="studs absolute inset-0 opacity-50" />
            <motion.div
              ref={imgRef}
              className="relative h-full w-full p-10"
              animate={{ scale: zoom ? 1.6 : 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 25 }}
              style={{ originX: ox, originY: oy }}
            >
              <SetImage src={set.imageUrl} alt={set.name} color={set.theme.color} className="h-full w-full" />
            </motion.div>
            <div className="absolute left-5 top-5 flex gap-2">
              {set.discountPercent > 0 && <span className="chip bg-brick-red py-1.5 text-sm text-white">−{set.discountPercent}%</span>}
              {set.isNew && <span className="chip bg-brick-yellow py-1.5 text-sm">{t('common.new')}</span>}
              {set.exclusive && <span className="chip bg-ink py-1.5 text-sm text-white">{t('common.exclusive')}</span>}
            </div>
          </motion.div>

          <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } } }}>
            <Item>
              <Link to={`/catalog?theme=${set.theme.slug}`} className="chip py-1.5 text-sm" style={{ background: set.theme.color, color: inkOn(set.theme.color) }}>
                {set.theme.name}
              </Link>
              <span className="ml-3 text-sm text-black/60">{t('set.item', { number: set.setNumber.replace(/-1$/, '') })}</span>
            </Item>
            <Item>
              <h1 className="mt-4 font-display text-4xl font-black leading-tight tracking-tight sm:text-5xl">{set.name}</h1>
            </Item>
            <Item>
              <a href="#reviews" className="mt-4 inline-flex items-center gap-2 text-sm text-black/60">
                {set.reviewCount > 0 ? (
                  <><Stars value={set.rating} /> <b className="text-ink">{set.rating.toFixed(1)}</b> · {t('common.reviews', { count: set.reviewCount })}</>
                ) : (
                  <><Star size={14} /> {t('set.firstReview')}</>
                )}
              </a>
            </Item>
            <Item>
              <div className="mt-8"><Price price={set.price} oldPrice={set.oldPrice} size="lg" /></div>
              <p className={clsx('mt-2 text-sm font-medium', set.stock > 5 ? 'text-brick-green' : set.stock > 0 ? 'text-amber-700' : 'text-black/60')}>
                {set.stock > 5 ? t('set.inStockShip') : set.stock > 0 ? t('set.onlyLeft', { count: set.stock }) : t('common.outOfStock')}
              </p>
            </Item>
            <Item>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <QuantityStepper value={qty} max={Math.max(1, Math.min(set.stock, 20))} onChange={setQty} />
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  disabled={set.stock <= 0}
                  onClick={() => addToCart(set, imgRef.current, qty)}
                  className="btn-yellow flex-1 py-4 text-base"
                >
                  <ShoppingBag size={18} /> {t('common.addToCart')}
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.85 }}
                  onClick={() => toggleWish(set)}
                  className="grid size-14 place-items-center rounded-full bg-white ring-1 ring-black/10"
                  aria-label={t('common.addToWishlist')}
                >
                  <Heart className={liked ? 'fill-brick-red text-brick-red' : ''} />
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.85 }}
                  onClick={share}
                  className="grid size-14 place-items-center rounded-full bg-white ring-1 ring-black/10"
                  aria-label={t('set.share')}
                  title={t('set.share')}
                >
                  <Share2 size={20} />
                </motion.button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => { if (!toggleCompare(set)) toast(t('compare.full', { max: MAX_COMPARE }), 'error') }}
                  className={clsx('chip py-2 text-sm ring-1 transition', comparing ? 'bg-ink text-white ring-ink' : 'bg-white ring-black/10 hover:ring-black/25')}
                  aria-pressed={comparing}
                >
                  <Scale size={15} /> {comparing ? t('compare.removeShort') : t('compare.addShort')}
                </button>
                <OwnToggle setId={set.id} />
                {set.stock > 0 && points && (
                  <span className="chip bg-brick-yellow/30 py-2 text-sm"><Sparkles size={15} /> {t('points.earnHint', { count: Math.floor(set.price) * points.perEuro })}</span>
                )}
              </div>
            </Item>
            <Item>
              <dl className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {specs.map((s) => (
                  <div key={s.label} className="rounded-3xl bg-white p-4 ring-1 ring-black/5">
                    <s.icon size={18} className="text-black/60" />
                    <dd className="mt-2 font-display text-xl font-bold">{s.value}</dd>
                    <dt className="text-xs text-black/60">{s.label}</dt>
                  </div>
                ))}
              </dl>
            </Item>
            <Item>
              <h2 className="mt-10 font-display text-lg font-bold">{t('set.about')}</h2>
              <p className="mt-3 leading-relaxed text-black/70">{description}</p>
            </Item>
            <Item>
              <div className="mt-8 space-y-3 rounded-3xl bg-white p-5 text-sm ring-1 ring-black/5">
                <p className="flex items-center gap-3"><Truck size={18} /> {t('set.deliveryNote')}</p>
                <p className="flex items-center gap-3"><ShieldCheck size={18} /> {t('set.genuineNote')}</p>
              </div>
            </Item>
          </motion.div>
        </div>
      </div>

      <Seo
        title={set.name}
        description={`${set.setNumber} · ${set.theme.name} · ${formatNumber(set.pieces)} pcs. ${data.description}`.slice(0, 158)}
        image={set.imageUrl}
        path={`/sets/${set.slug}`}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: set.name,
          sku: set.setNumber,
          mpn: set.setNumber,
          brand: { '@type': 'Brand', name: 'LEGO' },
          category: set.theme.name,
          image: set.imageUrl ?? undefined,
          description: data.description,
          ...(set.reviewCount > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: set.rating, reviewCount: set.reviewCount } } : {}),
          offers: {
            '@type': 'Offer',
            url: `${siteUrl()}/sets/${set.slug}`,
            priceCurrency: 'EUR',
            price: set.price,
            availability: set.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/NewCondition',
          },
        }}
      />

      <UsedOffers setId={set.id} slug={set.slug} />

      <Reviews slug={set.slug} />

      <SetPhotos set={set} />

      <AlternateBuilds set={set} />

      {related.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 pt-24">
          <SectionTitle eyebrow={set.theme.name} title={t('set.related')} />
          <div className="-mx-6 flex snap-x snap-mandatory gap-5 overflow-x-auto px-6 pb-6 [scrollbar-width:none]">
            {related.map((s, i) => (
              <div key={s.id} className="w-[280px] shrink-0 snap-start">
                <SetCard set={s} index={i} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function Item({ children }: { children: React.ReactNode }) {
  return (
    <motion.div variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } } }}>
      {children}
    </motion.div>
  )
}

function Reviews({ slug }: { slug: string }) {
  const t = useT()
  const user = useAuth((s) => s.user)
  const toast = useUi((s) => s.toast)
  const qc = useQueryClient()
  const [rating, setRating] = useState(5)
  const [hover, setHover] = useState(0)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [open, setOpen] = useState(false)
  const refreshMe = useRefreshMe()
  const reviewBonus = useShopConfig().data?.loyalty.reviewBonus ?? 50

  const { data } = useQuery({
    queryKey: ['reviews', slug],
    queryFn: () => api<Page<Review>>(`/sets/${slug}/reviews`, { query: { size: 20 } }),
  })

  const mutation = useMutation({
    mutationFn: () => api<Review>(`/sets/${slug}/reviews`, { method: 'POST', body: { rating, title, body } }),
    onSuccess: () => {
      toast(t('reviews.thanksPoints', { count: reviewBonus }))
      refreshMe()
      setOpen(false)
      setTitle('')
      setBody('')
      qc.invalidateQueries({ queryKey: ['reviews', slug] })
      qc.invalidateQueries({ queryKey: ['set', slug] })
    },
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })

  return (
    <section id="reviews" className="mx-auto max-w-7xl scroll-mt-28 px-6 pt-24">
      <SectionTitle
        eyebrow={t('reviews.eyebrow')}
        title={data?.totalElements ? t('common.reviews', { count: data.totalElements }) : t('reviews.none')}
        action={
          user ? (
            <button className="btn-primary" onClick={() => setOpen((v) => !v)}>{open ? t('reviews.cancel') : t('reviews.write')}</button>
          ) : (
            <Link to="/login" state={{ from: `/sets/${slug}` }} className="btn-ghost">{t('reviews.signIn')}</Link>
          )
        }
      />
      <AnimatePresence>
        {open && (
          <motion.form
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mb-8 overflow-hidden"
            onSubmit={(e) => { e.preventDefault(); mutation.mutate() }}
          >
            <div className="space-y-4 rounded-[28px] bg-white p-6 ring-1 ring-black/5">
              <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <motion.button type="button" key={i} whileHover={{ scale: 1.2, rotate: -8 }} whileTap={{ scale: 0.9 }} onMouseEnter={() => setHover(i)} onClick={() => setRating(i)} aria-label={t('reviews.starOf', { n: i })}>
                    <Star size={32} className={(hover || rating) >= i ? 'fill-amber-400 text-amber-400' : 'text-black/15'} />
                  </motion.button>
                ))}
              </div>
              <input className="input" placeholder={t('reviews.titlePh')} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
              <textarea className="input min-h-28" placeholder={t('reviews.bodyPh')} value={body} onChange={(e) => setBody(e.target.value)} required maxLength={2000} />
              <div className="flex flex-wrap items-center gap-3">
                <button className="btn-yellow" disabled={mutation.isPending}>{t('reviews.post')}</button>
                <span className="flex items-center gap-1.5 text-sm text-black/60"><Sparkles size={15} className="text-amber-500" /> {t('reviews.pointsHint', { count: reviewBonus })}</span>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
      <div className="grid gap-4 md:grid-cols-2">
        {data?.content.map((r, i) => (
          <motion.article
            key={r.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: (i % 2) * 0.08 }}
            className="rounded-[28px] bg-white p-6 ring-1 ring-black/5"
          >
            <div className="flex items-center justify-between">
              <Stars value={r.rating} />
              <span className="text-xs text-black/60">{formatDate(r.createdAt)}</span>
            </div>
            <h3 className="mt-3 font-display font-bold">{r.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-black/65">{r.body}</p>
            <p className="mt-4 text-sm font-semibold">{r.author}</p>
          </motion.article>
        ))}
      </div>
    </section>
  )
}

function OwnToggle({ setId }: { setId: number }) {
  const t = useT()
  const token = useAuth((s) => s.token)
  const qc = useQueryClient()
  const toast = useUi((s) => s.toast)
  const owned = useOwned()
  const has = owned.data?.includes(setId) ?? false
  const mutation = useMutation({
    mutationFn: (on: boolean) => api<number[]>(`/me/collection/${setId}`, { method: on ? 'PUT' : 'DELETE' }),
    onSuccess: (ids, on) => {
      qc.setQueryData(['collection', token], ids)
      qc.invalidateQueries({ queryKey: ['collector'] })
      toast(on ? t('collection.added') : t('collection.removed'))
    },
  })
  if (!token) return null
  return (
    <button
      onClick={() => mutation.mutate(!has)}
      disabled={mutation.isPending || owned.isLoading}
      className={clsx('chip py-2 text-sm ring-1 transition', has ? 'bg-brick-green text-snow ring-brick-green' : 'bg-white ring-black/10 hover:ring-black/25')}
      aria-pressed={has}
    >
      {has ? <Check size={15} /> : <Boxes size={15} />} {has ? t('collection.own') : t('collection.iOwn')}
    </button>
  )
}

function SetPhotos({ set }: { set: SetCardType }) {
  const t = useT()
  const user = useAuth((s) => s.user)
  const [composing, setComposing] = useState(false)
  return (
    <section className="mx-auto max-w-7xl px-6 pt-24">
      <SectionTitle
        eyebrow={t('community.eyebrow')}
        title={t('set.photos')}
        action={
          user ? (
            <button className="btn-primary" onClick={() => setComposing(true)}><Camera size={17} /> {t('set.sharePhoto')}</button>
          ) : (
            <Link to="/login" state={{ from: `/sets/${set.slug}` }} className="btn-ghost">{t('set.signInToShare')}</Link>
          )
        }
      />
      <PostGrid filter={{ set: set.slug }} empty={<p className="rounded-[28px] bg-white p-8 text-center text-black/60 ring-1 ring-black/5">{t('set.noPhotos')}</p>} />
      <Composer open={composing} onClose={() => setComposing(false)} presetSet={set} />
    </section>
  )
}

function UsedOffers({ setId, slug }: { setId: number; slug: string }) {
  const t = useT()
  const { data } = useQuery({ queryKey: ['set-offers', setId], queryFn: () => api<{ count: number; from: number | null }>(`/market/offers/${setId}`) })
  return (
    <section className="mx-auto max-w-7xl px-6 pt-16">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-white p-6 ring-1 ring-black/5">
        <div>
          <p className="font-display text-lg font-black">{t('market.onSetTitle')}</p>
          <p className="text-sm text-black/60">
            {data && data.count > 0 && data.from != null
              ? t('market.onSetOffers', { count: data.count, price: formatPrice(data.from) })
              : t('market.onSetNone')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {data && data.count > 0 && <Link to={`/market?set=${slug}`} className="btn-primary">{t('market.onSetSee')}</Link>}
          <Link to={`/market/sell?set=${slug}`} className="btn-ghost">{t('market.sellYours')}</Link>
        </div>
      </div>
    </section>
  )
}

function AlternateBuilds({ set }: { set: SetCardType }) {
  const t = useT()
  const { data } = useQuery({ queryKey: ['set-mocs', set.id], queryFn: () => api<MocCard[]>(`/sets/${set.id}/mocs`) })
  return (
    <section className="mx-auto max-w-7xl px-6 pt-24">
      <SectionTitle
        eyebrow={t('moc.eyebrow')}
        title={t('moc.alternates')}
        action={<Link to={`/mocs/new?base=${set.slug}`} className="btn-ghost">{t('moc.shareYours')}</Link>}
      />
      {data && data.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {data.map((m, i) => <MocCardView key={m.id} moc={m} index={i} />)}
        </div>
      ) : (
        <p className="rounded-[28px] bg-white p-8 text-center text-black/60 ring-1 ring-black/5">{t('moc.noAlternates')}</p>
      )}
    </section>
  )
}

/** Dark or white text, whichever reads better on a theme colour. */
function inkOn(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16)
  const lin = (c: number) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  const l = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255)
  return l > 0.18 ? '#14110f' : '#ffffff'
}
