import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Check, Clock, CreditCard, LoaderCircle, PackageOpen, RotateCcw, Sparkles, Truck, X } from 'lucide-react'
import clsx from 'clsx'
import { api, ApiError } from '../lib/api'
import type { Order, OrderStatus, SetCard } from '../lib/types'
import { formatDate, formatDateTime, formatPrice } from '../lib/format'
import { useRefreshMe } from '../lib/useMe'
import { useCart } from '../store/cart'
import { PartSwatch } from '../components/Mosaic'
import { useUi } from '../store/ui'
import { SetImage } from '../components/SetImage'
import { Confetti } from '../components/Confetti'
import { Empty } from '../components/Empty'
import { translate, useT, type MessageKey } from '../i18n'
import { Seo } from '../components/Seo'

const FLOW: { status: OrderStatus; label: MessageKey; icon: typeof Check }[] = [
  { status: 'PAID', label: 'order.paid', icon: CreditCard },
  { status: 'ASSEMBLING', label: 'order.packing', icon: PackageOpen },
  { status: 'SHIPPED', label: 'order.shipped', icon: Truck },
  { status: 'DELIVERED', label: 'order.delivered', icon: Check },
]

export const ORDER_LABELS: Record<OrderStatus, MessageKey> = {
  PENDING_PAYMENT: 'order.pending', PAID: 'order.paid', ASSEMBLING: 'order.packing', SHIPPED: 'order.shipped', DELIVERED: 'order.delivered', CANCELLED: 'order.cancelled',
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const t = useT()
  return (
    <span className={clsx('chip py-1.5', {
      'bg-black/10': status === 'CANCELLED',
      'bg-brick-green text-snow': status === 'DELIVERED',
      'bg-brick-blue text-snow': status === 'SHIPPED',
      'bg-amber-200 text-coal': status === 'PENDING_PAYMENT',
      'bg-brick-yellow text-coal': status === 'PAID' || status === 'ASSEMBLING',
    })}>
      {t(ORDER_LABELS[status])}
    </span>
  )
}

/** Puts every still-available set of an order back into the cart. */
export function useReorder() {
  const add = useCart((s) => s.add)
  const openCart = useUi((s) => s.setCartOpen)
  const toast = useUi((s) => s.toast)
  return async (o: Order) => {
    const ids = o.items.map((i) => i.setId).filter((id): id is number => id !== null)
    if (!ids.length) return
    const sets = await api<SetCard[]>('/sets/by-ids', { query: { ids: ids.join(',') } })
    let added = 0
    for (const item of o.items) {
      const set = sets.find((s) => s.id === item.setId)
      if (set && set.stock > 0) { add(set, item.quantity); added++ }
    }
    if (added) {
      toast(translate('order.reordered', { count: added }))
      openCart(true)
    } else {
      toast(translate('order.reorderNone'), 'error')
    }
  }
}

export default function OrderPage() {
  const t = useT()
  const { number = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const toast = useUi((s) => s.toast)
  const refreshMe = useRefreshMe()
  const reorder = useReorder()
  const sessionId = params.get('session_id')
  const cancelledAtStripe = params.get('cancelled') === '1'
  const isNew = params.get('new') === '1' || params.get('paid') === '1'
  const confirmed = useRef(false)
  const [confirming, setConfirming] = useState(false)

  const { data: o, isLoading, isError } = useQuery({
    queryKey: ['order', number],
    queryFn: () => api<Order>(`/orders/${number}`),
    // the demo timeline moves on by itself: keep the page live while the order is underway
    refetchInterval: (q) => (q.state.data && ['PENDING_PAYMENT', 'PAID', 'ASSEMBLING', 'SHIPPED'].includes(q.state.data.status) ? 15_000 : false),
  })

  // back from Stripe Checkout: verify the session right away instead of waiting for the webhook
  useEffect(() => {
    if (!sessionId || confirmed.current) return
    confirmed.current = true
    api<Order>(`/orders/${number}/confirm`, { method: 'POST', query: { session_id: sessionId } })
      .then((fresh) => {
        qc.setQueryData(['order', number], fresh)
        qc.invalidateQueries({ queryKey: ['orders'] })
        refreshMe()
        setParams({ new: '1' }, { replace: true })
      })
      .catch(() => undefined)
  }, [sessionId, number, qc, refreshMe, setParams])

  const cancel = useMutation({
    mutationFn: () => api<Order>(`/orders/${number}/cancel`, { method: 'POST' }),
    onSuccess: (fresh) => {
      qc.setQueryData(['order', number], fresh)
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: ['sets'] })
      refreshMe()
      toast(t('order.cancelledToast'))
    },
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })

  const pay = useMutation({
    mutationFn: () => api<{ paymentUrl: string }>(`/orders/${number}/pay`, { method: 'POST' }),
    onSuccess: (r) => { window.location.href = r.paymentUrl },
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })

  if (isLoading) return <div className="mx-auto max-w-3xl px-6 pt-32"><div className="skeleton h-96" /></div>
  if (isError || !o) return <div className="pt-32"><Empty title={t('order.notFound')} action={<Link to="/account" className="btn-primary">{t('order.myOrders')}</Link>} /></div>

  const current = FLOW.findIndex((f) => f.status === o.status)
  const at = (s: OrderStatus) => o.timeline.find((e) => e.status === s)?.at
  const pending = o.status === 'PENDING_PAYMENT'
  const celebrate = isNew && !pending && o.status !== 'CANCELLED'

  return (
    <div className="mx-auto max-w-3xl px-6 pt-32">
      <Seo title={t('seo.order')} noindex />
      {celebrate && <Confetti />}
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
        {celebrate && (
          <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', delay: 0.2 }} className="mx-auto mb-6 grid size-20 place-items-center rounded-full bg-brick-green text-snow">
            <Check size={40} strokeWidth={3} />
          </motion.div>
        )}
        <h1 className="font-display text-4xl font-black">{celebrate ? t('order.placed') : t('order.title', { number: o.number })}</h1>
        <p className="mt-2 text-black/60">
          {celebrate ? t('order.placedText', { number: o.number }) : formatDate(o.createdAt)}
        </p>
        {celebrate && o.pointsEarned > 0 && (
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="chip mx-auto mt-4 bg-brick-yellow py-2 text-sm text-coal">
            <Sparkles size={15} /> {t('order.pointsEarned', { count: o.pointsEarned })}
          </motion.p>
        )}
      </motion.div>

      {pending && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-10 flex flex-wrap items-center gap-4 rounded-[28px] bg-amber-100 p-5 text-coal">
          <Clock size={22} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{cancelledAtStripe ? t('order.paymentCancelled') : t('order.awaitingPayment')}</p>
            <p className="text-sm opacity-70">{t('order.awaitingPaymentText')}</p>
          </div>
          <button className="btn rounded-full bg-coal text-snow" onClick={() => pay.mutate()} disabled={pay.isPending}>
            {pay.isPending ? <LoaderCircle size={16} className="animate-spin" /> : <CreditCard size={16} />} {t('order.payNow')}
          </button>
        </motion.div>
      )}

      {o.status !== 'CANCELLED' && !pending && (
        <ol className="mt-12 grid grid-cols-4 gap-2">
          {FLOW.map((f, i) => {
            const done = i <= current
            return (
              <li key={f.status} className="text-center">
                <motion.span
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: i === current ? [1, 1.15, 1] : 1, opacity: 1 }}
                  transition={{ delay: 0.3 + i * 0.2, duration: i === current ? 0.6 : 0.3 }}
                  className={clsx('mx-auto mb-3 grid size-11 place-items-center rounded-2xl', done ? 'bg-brick-green text-snow' : 'bg-black/5 text-black/35')}
                >
                  <f.icon size={19} />
                </motion.span>
                <div className="relative h-2 overflow-hidden rounded-full bg-black/10">
                  <motion.div className="h-full bg-brick-green" initial={{ width: 0 }} animate={{ width: done ? '100%' : 0 }} transition={{ delay: 0.4 + i * 0.25, duration: 0.5 }} />
                </div>
                <p className={clsx('mt-2 text-xs font-semibold', done ? 'text-ink' : 'text-black/35')}>{t(f.label)}</p>
                {at(f.status) && <p className="text-[11px] text-black/60">{formatDateTime(at(f.status)!)}</p>}
              </li>
            )
          })}
        </ol>
      )}

      {o.trackingNumber && (
        <p className="mt-6 flex items-center justify-center gap-2 text-sm">
          <Truck size={16} /> {t('order.tracking')}: <b className="font-mono">{o.trackingNumber}</b>
        </p>
      )}
      {o.status === 'CANCELLED' && (
        <p className="mt-10 flex items-center justify-center gap-2 rounded-2xl bg-black/5 p-4 text-sm"><X size={16} /> {t('order.cancelledText')}</p>
      )}

      <div className="mt-10 rounded-[32px] bg-white p-6 ring-1 ring-black/5 sm:p-8">
        <ul className="divide-y divide-black/5">
          {o.items.map((it) => (
            <li key={`${it.slug}-${it.setNumber}`} className="flex items-center gap-4 py-3">
              {it.slug ? (
                <Link to={`/sets/${it.slug}`} className="size-16 shrink-0 rounded-2xl bg-[#f6f3ec] p-1.5">
                  <SetImage src={it.imageUrl} alt={it.name} className="h-full w-full" />
                </Link>
              ) : (
                <span className="size-16 shrink-0 rounded-2xl bg-[#f6f3ec] p-3"><PartSwatch color="#9ba19d" className="h-full w-full" /></span>
              )}
              <div className="flex-1">
                {it.slug ? <Link to={`/sets/${it.slug}`} className="font-semibold hover:underline">{it.name}</Link>
                  : <span className="font-semibold">{it.name} <span className="text-sm font-normal text-black/60">#{it.setNumber}</span></span>}
                <p className="text-sm text-black/60">{it.quantity} × {formatPrice(it.unitPrice)}</p>
              </div>
              <span className="font-semibold">{formatPrice(it.unitPrice * it.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1.5 border-t border-black/5 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-black/60">{t('common.items')}</dt><dd>{formatPrice(o.subtotal)}</dd></div>
          {o.discount > 0 && <div className="flex justify-between text-brick-green"><dt>{t('order.discountCode', { code: o.promoCode ?? '' })}</dt><dd>−{formatPrice(o.discount)}</dd></div>}
          {o.pointsDiscount > 0 && <div className="flex justify-between text-brick-green"><dt>{t('points.used', { count: o.pointsUsed })}</dt><dd>−{formatPrice(o.pointsDiscount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-black/60">{t('common.delivery')}</dt><dd>{o.shipping === 0 ? t('common.free') : formatPrice(o.shipping)}</dd></div>
          <div className="flex justify-between pt-2 font-display text-xl font-black"><dt>{t('common.total')}</dt><dd>{formatPrice(o.total)}</dd></div>
        </dl>
        <div className="mt-6 grid gap-4 rounded-2xl bg-black/[0.03] p-4 text-sm sm:grid-cols-2">
          <div>
            <p className="font-semibold">{t('common.delivery')}</p>
            <p className="text-black/60">{o.fullName}<br />{o.street}, {o.postalCode} {o.city}, {o.country}</p>
          </div>
          <div>
            <p className="font-semibold">{t('common.payment')}</p>
            <p className="text-black/60">{o.paymentMethod === 'stripe' ? t('order.stripe') : t('order.card', { last4: o.paymentLast4 ?? '' })}</p>
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button onClick={() => reorder(o).catch(() => toast(t('common.error'), 'error'))} className="btn-yellow"><RotateCcw size={16} /> {t('order.reorder')}</button>
        {o.cancellable && (
          <motion.button
            layout
            onClick={() => (confirming ? cancel.mutate() : setConfirming(true))}
            onBlur={() => setConfirming(false)}
            disabled={cancel.isPending}
            className={clsx('btn', confirming ? 'bg-brick-red text-snow' : 'btn-ghost text-brick-red')}
          >
            {cancel.isPending ? <LoaderCircle size={16} className="animate-spin" /> : <X size={16} />}
            {confirming ? t('order.cancelConfirm') : t('order.cancel')}
          </motion.button>
        )}
        <button onClick={() => navigate('/account')} className="btn-ghost">{t('order.all')}</button>
      </div>
    </div>
  )
}
