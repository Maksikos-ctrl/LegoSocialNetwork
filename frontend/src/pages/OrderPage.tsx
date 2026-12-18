import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Check } from 'lucide-react'
import clsx from 'clsx'
import { api } from '../lib/api'
import type { Order, OrderStatus } from '../lib/types'
import { formatDate, formatPrice } from '../lib/format'
import { SetImage } from '../components/SetImage'
import { Confetti } from '../components/Confetti'
import { Empty } from '../components/Empty'
import { useT, type MessageKey } from '../i18n'

const FLOW: { status: OrderStatus; label: MessageKey }[] = [
  { status: 'PAID', label: 'order.paid' },
  { status: 'ASSEMBLING', label: 'order.packing' },
  { status: 'SHIPPED', label: 'order.shipped' },
  { status: 'DELIVERED', label: 'order.delivered' },
]

const LABELS: Record<OrderStatus, MessageKey> = {
  PAID: 'order.paid', ASSEMBLING: 'order.packing', SHIPPED: 'order.shipped', DELIVERED: 'order.delivered', CANCELLED: 'order.cancelled',
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const t = useT()
  return (
    <span className={clsx('chip py-1.5', status === 'CANCELLED' ? 'bg-black/10' : status === 'DELIVERED' ? 'bg-brick-green text-white' : 'bg-brick-yellow')}>
      {t(LABELS[status])}
    </span>
  )
}

export default function OrderPage() {
  const t = useT()
  const { number = '' } = useParams()
  const [params] = useSearchParams()
  const isNew = params.get('new') === '1'
  const { data: o, isLoading, isError } = useQuery({ queryKey: ['order', number], queryFn: () => api<Order>(`/orders/${number}`) })

  if (isLoading) return <div className="mx-auto max-w-3xl px-6 pt-32"><div className="skeleton h-96" /></div>
  if (isError || !o) return <div className="pt-32"><Empty title={t('order.notFound')} action={<Link to="/account" className="btn-primary">{t('order.myOrders')}</Link>} /></div>

  const current = FLOW.findIndex((f) => f.status === o.status)

  return (
    <div className="mx-auto max-w-3xl px-6 pt-32">
      {isNew && <Confetti />}
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
        {isNew && (
          <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', delay: 0.2 }} className="mx-auto mb-6 grid size-20 place-items-center rounded-full bg-brick-green text-white">
            <Check size={40} strokeWidth={3} />
          </motion.div>
        )}
        <h1 className="font-display text-4xl font-black">{isNew ? t('order.placed') : t('order.title', { number: o.number })}</h1>
        <p className="mt-2 text-black/55">
          {isNew ? t('order.placedText', { number: o.number }) : formatDate(o.createdAt)}
        </p>
      </motion.div>

      {o.status !== 'CANCELLED' && (
        <ol className="mt-12 grid grid-cols-4 gap-2">
          {FLOW.map((f, i) => (
            <li key={f.status} className="text-center">
              <div className="relative h-2 overflow-hidden rounded-full bg-black/10">
                <motion.div className="h-full bg-brick-green" initial={{ width: 0 }} animate={{ width: i <= current ? '100%' : 0 }} transition={{ delay: 0.4 + i * 0.25, duration: 0.5 }} />
              </div>
              <p className={clsx('mt-2 text-xs font-semibold', i <= current ? 'text-ink' : 'text-black/35')}>{t(f.label)}</p>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-10 rounded-[32px] bg-white p-6 ring-1 ring-black/5 sm:p-8">
        <ul className="divide-y divide-black/5">
          {o.items.map((it) => (
            <li key={it.slug} className="flex items-center gap-4 py-3">
              <Link to={`/sets/${it.slug}`} className="size-16 shrink-0 rounded-2xl bg-[#f6f3ec] p-1.5">
                <SetImage src={it.imageUrl} alt={it.name} className="h-full w-full" />
              </Link>
              <div className="flex-1">
                <Link to={`/sets/${it.slug}`} className="font-semibold hover:underline">{it.name}</Link>
                <p className="text-sm text-black/50">{it.quantity} × {formatPrice(it.unitPrice)}</p>
              </div>
              <span className="font-semibold">{formatPrice(it.unitPrice * it.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1.5 border-t border-black/5 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-black/55">{t('common.items')}</dt><dd>{formatPrice(o.subtotal)}</dd></div>
          {o.discount > 0 && <div className="flex justify-between text-brick-green"><dt>{t('order.discountCode', { code: o.promoCode ?? '' })}</dt><dd>−{formatPrice(o.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-black/55">{t('common.delivery')}</dt><dd>{o.shipping === 0 ? t('common.free') : formatPrice(o.shipping)}</dd></div>
          <div className="flex justify-between pt-2 font-display text-xl font-black"><dt>{t('common.total')}</dt><dd>{formatPrice(o.total)}</dd></div>
        </dl>
        <div className="mt-6 grid gap-4 rounded-2xl bg-black/[0.03] p-4 text-sm sm:grid-cols-2">
          <div>
            <p className="font-semibold">{t('common.delivery')}</p>
            <p className="text-black/60">{o.fullName}<br />{o.street}, {o.postalCode} {o.city}, {o.country}</p>
          </div>
          <div>
            <p className="font-semibold">{t('common.payment')}</p>
            <p className="text-black/60">{t('order.card', { last4: o.paymentLast4 })}</p>
          </div>
        </div>
      </div>

      <div className="mt-8 flex justify-center gap-3">
        <Link to="/catalog" className="btn-yellow">{t('order.continue')}</Link>
        <Link to="/account" className="btn-ghost">{t('order.all')}</Link>
      </div>
    </div>
  )
}
