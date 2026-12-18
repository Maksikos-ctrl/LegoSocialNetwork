import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { BellRing, Mail, PackageCheck, ShoppingBag, TrendingDown, X } from 'lucide-react'
import clsx from 'clsx'
import { api } from '../lib/api'
import type { SetCard } from '../lib/types'
import { formatPrice } from '../lib/format'
import { useWishlist } from '../store/wishlist'
import { useAuth } from '../store/auth'
import { SetImage } from '../components/SetImage'
import { Price } from '../components/Price'
import { Empty } from '../components/Empty'
import { useAddToCart } from '../components/useAddToCart'
import { useT } from '../i18n'
import { Seo } from '../components/Seo'

export default function Wishlist() {
  const t = useT()
  const saved = useWishlist((s) => s.items)
  const alerts = useWishlist((s) => s.alerts)
  const setAlerts = useWishlist((s) => s.setAlerts)
  const toggle = useWishlist((s) => s.toggle)
  const user = useAuth((s) => s.user)
  const addToCart = useAddToCart()
  const ids = saved.map((s) => s.id)
  // current prices and stock
  const { data: fresh } = useQuery({
    queryKey: ['wishlist-fresh', ids],
    queryFn: () => api<SetCard[]>('/sets/by-ids', { query: { ids: ids.join(',') } }),
    enabled: ids.length > 0,
  })
  const items = saved.map((s) => fresh?.find((f) => f.id === s.id) ?? s)

  return (
    <div className="mx-auto max-w-5xl px-6 pt-32">
      <Seo title={t('nav.wishlist')} noindex />
      <h1 className="font-display text-5xl font-black tracking-tight">{t('wishlist.title')}</h1>
      {items.length > 0 && (
        <div className={clsx('mt-6 flex flex-wrap items-center gap-3 rounded-3xl p-4 text-sm', user ? 'bg-brick-green/10' : 'bg-brick-yellow/30')}>
          <BellRing size={18} className={user ? 'text-brick-green' : ''} />
          <span className="flex-1">{user ? t('wishlist.alertsOn', { email: user.email }) : t('wishlist.alertsGuest')}</span>
          {!user && <Link to="/login" state={{ from: '/wishlist' }} className="btn-primary px-5 py-2 text-sm">{t('nav.signIn')}</Link>}
        </div>
      )}
      {items.length === 0 ? (
        <Empty title={t('wishlist.emptyTitle')} text={t('wishlist.emptyText')} action={<Link to="/catalog" className="btn-yellow">{t('common.browseCatalog')}</Link>} />
      ) : (
        <motion.ul layout className="mt-8 space-y-4">
          <AnimatePresence initial={false}>
            {items.map((s, i) => {
              const a = alerts[s.id] ?? { notifyPrice: true, notifyStock: true, priceWhenAdded: null }
              const diff = a.priceWhenAdded !== null ? a.priceWhenAdded - s.price : 0
              return (
                <motion.li
                  key={s.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }}
                  exit={{ opacity: 0, x: -60, height: 0, marginTop: 0 }}
                  className="flex flex-wrap items-center gap-4 rounded-[28px] bg-white p-4 ring-1 ring-black/5 sm:flex-nowrap sm:gap-5"
                >
                  <Link to={`/sets/${s.slug}`} className="size-24 shrink-0 rounded-2xl bg-[#f6f3ec] p-2">
                    <SetImage src={s.imageUrl} alt={s.name} color={s.theme.color} className="h-full w-full" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-black/60">{s.theme.name} · #{s.setNumber.replace(/-1$/, '')}</p>
                    <Link to={`/sets/${s.slug}`} className="font-display font-semibold leading-snug hover:underline">{s.name}</Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Price price={s.price} oldPrice={s.oldPrice} />
                      {diff > 0.009 && (
                        <span className="chip bg-brick-green text-snow"><TrendingDown size={13} /> {t('wishlist.cheaper', { amount: formatPrice(diff) })}</span>
                      )}
                      {s.stock <= 0 && <span className="chip bg-black/10">{t('common.outOfStock')}</span>}
                    </div>
                    {user && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <AlertChip on={a.notifyPrice} onClick={() => setAlerts(s.id, { notifyPrice: !a.notifyPrice })} icon={<Mail size={13} />} label={t('wishlist.alertPrice')} />
                        <AlertChip on={a.notifyStock} onClick={() => setAlerts(s.id, { notifyStock: !a.notifyStock })} icon={<PackageCheck size={13} />} label={t('wishlist.alertStock')} />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button disabled={s.stock <= 0} onClick={(e) => addToCart(s, e.currentTarget)} className="btn-yellow px-4 py-2.5 text-sm">
                      <ShoppingBag size={16} /> <span className="hidden sm:inline">{t('common.addToCart')}</span>
                    </button>
                    <button onClick={() => toggle(s)} className="grid size-10 place-items-center rounded-full text-black/60 transition hover:bg-black/5 hover:text-brick-red" aria-label={t('common.removeFromWishlist')}>
                      <X size={18} />
                    </button>
                  </div>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  )
}

function AlertChip({ on, onClick, icon, label }: { on: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={clsx('chip py-1.5 ring-1 transition', on ? 'bg-ink text-white ring-ink' : 'bg-transparent text-black/60 ring-black/15 hover:ring-black/30')}>
      {icon} {label}
      <span className={clsx('ml-1 inline-block h-3.5 w-6 rounded-full p-0.5 transition', on ? 'bg-brick-yellow' : 'bg-black/15')}>
        <motion.span layout className={clsx('block size-2.5 rounded-full bg-white', on && 'ml-auto')} />
      </span>
    </button>
  )
}
