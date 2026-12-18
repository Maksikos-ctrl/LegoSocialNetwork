import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { LogOut, Package } from 'lucide-react'
import { api } from '../lib/api'
import type { Order } from '../lib/types'
import { formatDate, formatPrice } from '../lib/format'
import { useAuth } from '../store/auth'
import { SetImage } from '../components/SetImage'
import { Empty } from '../components/Empty'
import { StatusBadge } from './OrderPage'
import { useT } from '../i18n'

export default function Account() {
  const t = useT()
  const user = useAuth((s) => s.user)!
  const logout = useAuth((s) => s.logout)
  const navigate = useNavigate()
  const { data: orders, isLoading } = useQuery({ queryKey: ['orders'], queryFn: () => api<Order[]>('/orders') })
  const spent = orders?.reduce((s, o) => s + o.total, 0) ?? 0
  const pieces = orders?.reduce((s, o) => s + o.items.reduce((n, i) => n + i.quantity, 0), 0) ?? 0

  return (
    <div className="mx-auto max-w-5xl px-6 pt-32">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-black/40">{t('account.eyebrow')}</p>
          <h1 className="font-display text-4xl font-black sm:text-5xl">{t('account.hi', { name: user.firstName })}</h1>
          <p className="mt-2 text-black/50">{user.email}</p>
        </div>
        <button className="btn-ghost" onClick={() => { logout(); navigate('/') }}>
          <LogOut size={16} /> {t('account.signOut')}
        </button>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          { label: t('account.orders', { count: orders?.length ?? 0 }), value: orders?.length ?? 0, bg: 'bg-brick-yellow' },
          { label: t('account.setsBought', { count: pieces }), value: pieces, bg: 'bg-brick-blue text-white' },
          { label: t('account.spent'), value: formatPrice(spent), bg: 'bg-brick-red text-white' },
        ].map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className={`rounded-[28px] p-6 ${s.bg}`}>
            <p className="font-display text-3xl font-black">{s.value}</p>
            <p className="text-sm opacity-75">{s.label}</p>
          </motion.div>
        ))}
      </div>

      <h2 className="mt-14 font-display text-2xl font-bold">{t('account.myOrders')}</h2>
      {isLoading ? (
        <div className="mt-6 space-y-4">{[0, 1].map((i) => <div key={i} className="skeleton h-32" />)}</div>
      ) : !orders?.length ? (
        <Empty title={t('account.noOrders')} text={t('account.noOrdersText')} action={<Link to="/catalog" className="btn-yellow">{t('common.browseCatalog')}</Link>} />
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((o, i) => (
            <motion.div key={o.number} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Link to={`/orders/${o.number}`} className="group flex flex-wrap items-center gap-5 rounded-[28px] bg-white p-5 ring-1 ring-black/5 transition hover:shadow-xl">
                <span className="grid size-12 place-items-center rounded-2xl bg-black/5"><Package size={20} /></span>
                <div className="min-w-[140px]">
                  <p className="font-display font-bold">{o.number}</p>
                  <p className="text-sm text-black/50">{formatDate(o.createdAt)}</p>
                </div>
                <div className="flex -space-x-3">
                  {o.items.slice(0, 4).map((it) => (
                    <div key={it.slug} className="size-12 rounded-xl bg-[#f6f3ec] p-1 ring-2 ring-white">
                      <SetImage src={it.imageUrl} alt={it.name} className="h-full w-full" />
                    </div>
                  ))}
                </div>
                <StatusBadge status={o.status} />
                <span className="ml-auto font-display text-lg font-bold">{formatPrice(o.total)}</span>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
