import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { Gift, Handshake, KeyRound, LayoutDashboard, MessageCircle, LogOut, MapPin, Package, Pencil, Plus, RotateCcw, Sparkles, Star, Trash2, User as UserIcon, X } from 'lucide-react'
import clsx from 'clsx'
import { api, ApiError } from '../lib/api'
import type { Address, Order, Points, PointsReason, User } from '../lib/types'
import { formatDate, formatNumber, formatPrice } from '../lib/format'
import { useAuth } from '../store/auth'
import { useUi } from '../store/ui'
import { LANGS, useLang, useT, type Lang, type MessageKey } from '../i18n'
import { SetImage } from '../components/SetImage'
import { Empty } from '../components/Empty'
import { Avatar } from '../components/Avatar'
import { StatusBadge, useReorder } from './OrderPage'
import { Seo } from '../components/Seo'

const TABS = [
  { id: 'orders', label: 'account.tabOrders', icon: Package },
  { id: 'points', label: 'account.tabPoints', icon: Sparkles },
  { id: 'profile', label: 'account.tabProfile', icon: UserIcon },
  { id: 'addresses', label: 'account.tabAddresses', icon: MapPin },
  { id: 'security', label: 'account.tabSecurity', icon: KeyRound },
] as const

type TabId = (typeof TABS)[number]['id']

export default function Account() {
  const t = useT()
  const user = useAuth((s) => s.user)!
  const logout = useAuth((s) => s.logout)
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = (TABS.some((x) => x.id === params.get('tab')) ? params.get('tab') : 'orders') as TabId
  const { data: orders } = useQuery({ queryKey: ['orders'], queryFn: () => api<Order[]>('/orders') })
  const paid = orders?.filter((o) => o.status !== 'CANCELLED' && o.status !== 'PENDING_PAYMENT') ?? []
  const spent = paid.reduce((s, o) => s + o.total, 0)
  const bought = paid.reduce((s, o) => s + o.items.reduce((n, i) => n + i.quantity, 0), 0)

  return (
    <div className="mx-auto max-w-5xl px-6 pt-32">
      <Seo title={t('nav.account')} noindex />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-5">
          <Avatar collector={{ name: user.firstName, avatarColor: user.avatarColor }} size={72} />
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-black/60">{t('account.eyebrow')}</p>
            <h1 className="font-display text-3xl font-black sm:text-4xl">{t('account.hi', { name: user.firstName })}</h1>
            <Link to={`/u/${user.handle}`} className="text-sm text-black/60 hover:text-ink hover:underline">@{user.handle} · {t('account.publicProfile')}</Link>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {user.role === 'ADMIN' && <Link to="/admin" className="btn-yellow"><LayoutDashboard size={16} /> {t('admin.title')}</Link>}
          <Link to="/market/deals" className="btn-ghost"><Handshake size={16} /> {t('market.myDeals')}</Link>
          <Link to="/messages" className="btn-ghost"><MessageCircle size={16} /> {t('chat.title')}</Link>
          <button className="btn-ghost" onClick={() => { logout(); navigate('/') }}>
            <LogOut size={16} /> {t('account.signOut')}
          </button>
        </div>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-4">
        {[
          { label: t('account.orders', { count: paid.length }), value: formatNumber(paid.length), bg: 'bg-brick-yellow' },
          { label: t('account.setsBought', { count: bought }), value: formatNumber(bought), bg: 'bg-brick-blue text-snow' },
          { label: t('account.spent'), value: formatPrice(spent), bg: 'bg-brick-red text-snow' },
          { label: t('points.label'), value: formatNumber(user.points), bg: 'bg-ink text-white', to: 'points' as TabId },
        ].map((s, i) => (
          <motion.button
            key={i}
            type="button"
            onClick={() => s.to && setParams({ tab: s.to })}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            whileHover={s.to ? { y: -4 } : undefined}
            className={clsx('rounded-[28px] p-6 text-left', s.bg, !s.to && 'cursor-default')}
          >
            <p className="font-display text-3xl font-black">{s.value}</p>
            <p className="text-sm opacity-75">{s.label}</p>
          </motion.button>
        ))}
      </div>

      <div className="-mx-6 mt-12 overflow-x-auto px-6 [scrollbar-width:none]">
        <div className="inline-flex gap-1 rounded-full bg-black/5 p-1" role="tablist">
          {TABS.map((x) => (
            <button key={x.id} role="tab" aria-selected={tab === x.id} onClick={() => setParams({ tab: x.id })} className={clsx('relative flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition', tab === x.id ? 'text-white' : 'text-black/60 hover:text-ink')}>
              {tab === x.id && <motion.span layoutId="account-tab" className="absolute inset-0 rounded-full bg-ink" />}
              <x.icon size={15} className="relative" />
              <span className="relative">{t(x.label as MessageKey)}</span>
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.2 }} className="mt-8">
          {tab === 'orders' && <OrdersTab orders={orders} />}
          {tab === 'points' && <PointsTab />}
          {tab === 'profile' && <ProfileTab user={user} />}
          {tab === 'addresses' && <AddressesTab />}
          {tab === 'security' && <SecurityTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function OrdersTab({ orders }: { orders?: Order[] }) {
  const t = useT()
  const reorder = useReorder()
  if (!orders) return <div className="space-y-4">{[0, 1].map((i) => <div key={i} className="skeleton h-32" />)}</div>
  if (!orders.length) return <Empty title={t('account.noOrders')} text={t('account.noOrdersText')} action={<Link to="/catalog" className="btn-yellow">{t('common.browseCatalog')}</Link>} />
  return (
    <div className="space-y-4">
      {orders.map((o, i) => (
        <motion.div key={o.number} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="flex flex-wrap items-center gap-5 rounded-[28px] bg-white p-5 ring-1 ring-black/5 transition hover:shadow-xl">
          <Link to={`/orders/${o.number}`} className="flex min-w-0 flex-1 flex-wrap items-center gap-5">
            <span className="grid size-12 place-items-center rounded-2xl bg-black/5"><Package size={20} /></span>
            <div className="min-w-[140px]">
              <p className="font-display font-bold">{o.number}</p>
              <p className="text-sm text-black/60">{formatDate(o.createdAt)}</p>
            </div>
            <div className="flex -space-x-3">
              {o.items.slice(0, 4).map((it) => (
                <div key={`${it.slug}-${it.setNumber}`} className="size-12 rounded-xl bg-[#f6f3ec] p-1 ring-2 ring-white">
                  <SetImage src={it.imageUrl} alt={it.name} className="h-full w-full" />
                </div>
              ))}
            </div>
            <StatusBadge status={o.status} />
            <span className="ml-auto font-display text-lg font-bold">{formatPrice(o.total)}</span>
          </Link>
          <button onClick={() => reorder(o)} className="btn-ghost px-4 py-2 text-sm" title={t('order.reorder')}>
            <RotateCcw size={15} /> {t('order.reorder')}
          </button>
        </motion.div>
      ))}
    </div>
  )
}

const REASONS: Record<PointsReason, MessageKey> = {
  WELCOME: 'points.WELCOME', PURCHASE: 'points.PURCHASE', REVIEW: 'points.REVIEW', REDEEM: 'points.REDEEM', REFUND: 'points.REFUND',
}
const REASON_ICONS = { WELCOME: Gift, PURCHASE: Package, REVIEW: Star, REDEEM: Sparkles, REFUND: RotateCcw }

function PointsTab() {
  const t = useT()
  const { data } = useQuery({ queryKey: ['points'], queryFn: () => api<Points>('/me/points') })
  if (!data) return <div className="skeleton h-64" />
  const nextReward = 500
  const progress = Math.min(1, (data.balance % nextReward) / nextReward)
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-brick-yellow to-amber-400 p-7 text-coal">
        <div className="studs absolute inset-0 opacity-40" />
        <div className="relative">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] opacity-60">{t('points.balance')}</p>
          <p className="mt-2 font-display text-6xl font-black tabular-nums">{formatNumber(data.balance)}</p>
          <p className="mt-1 font-semibold">{t('points.worth', { amount: formatPrice(data.balanceValue) })}</p>
          <div className="mt-6 h-3 overflow-hidden rounded-full bg-black/10">
            <motion.div className="h-full rounded-full bg-coal" initial={{ width: 0 }} animate={{ width: `${progress * 100}%` }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} />
          </div>
          <p className="mt-2 text-sm opacity-70">{t('points.next', { count: nextReward - (data.balance % nextReward), value: formatPrice(nextReward * data.pointValue) })}</p>
          <ul className="mt-6 space-y-2 text-sm">
            <li className="flex items-center gap-2"><Package size={16} /> {t('points.ruleBuy', { count: data.perEuro })}</li>
            <li className="flex items-center gap-2"><Star size={16} /> {t('points.ruleReview', { count: data.reviewBonus })}</li>
            <li className="flex items-center gap-2"><Sparkles size={16} /> {t('points.ruleSpend', { value: formatPrice(100 * data.pointValue) })}</li>
          </ul>
        </div>
      </div>
      <div className="rounded-[32px] bg-white p-6 ring-1 ring-black/5">
        <h3 className="font-display text-lg font-bold">{t('points.history')}</h3>
        {data.history.length === 0 ? (
          <p className="mt-4 text-sm text-black/60">{t('points.noHistory')}</p>
        ) : (
          <ul className="mt-4 divide-y divide-black/5">
            {data.history.map((h, i) => {
              const Icon = REASON_ICONS[h.reason]
              return (
                <motion.li key={i} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="flex items-center gap-3 py-3">
                  <span className="grid size-9 place-items-center rounded-xl bg-black/5"><Icon size={16} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{t(REASONS[h.reason])}</span>
                    <span className="block truncate text-xs text-black/60">{[h.reference, formatDate(h.createdAt)].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className={clsx('font-display font-bold tabular-nums', h.amount > 0 ? 'text-brick-green' : 'text-brick-red')}>
                    {h.amount > 0 ? '+' : '−'}{formatNumber(Math.abs(h.amount))}
                  </span>
                </motion.li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

const COLORS = ['#ffd500', '#e3000b', '#0057a8', '#00852b', '#f97316', '#a855f7', '#ec4899', '#14b8a6']

function ProfileTab({ user }: { user: User }) {
  const t = useT()
  const setUser = useAuth((s) => s.setUser)
  const setLang = useLang((s) => s.setLang)
  const toast = useUi((s) => s.toast)
  const [form, setForm] = useState({
    firstName: user.firstName, lastName: user.lastName ?? '', handle: user.handle, bio: user.bio ?? '',
    avatarColor: user.avatarColor ?? COLORS[0], lang: (user.lang ?? 'en') as Lang,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const save = useMutation({
    mutationFn: () => api<User>('/me/profile', { method: 'PUT', body: form }),
    onSuccess: (u) => {
      setUser(u)
      setErrors({})
      setLang(form.lang)
      toast(t('account.saved'))
    },
    onError: (e) => {
      if (e instanceof ApiError) { setErrors(e.fields); toast(e.message, 'error') }
    },
  })
  const field = (key: 'firstName' | 'lastName' | 'handle', label: string, extra?: React.ReactNode) => (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <span className="relative block">
        {extra}
        <input className={clsx('input', key === 'handle' && 'pl-9', errors[key] && 'border-brick-red')} value={form[key]} onChange={(e) => setForm({ ...form, [key]: key === 'handle' ? e.target.value.toLowerCase() : e.target.value })} />
      </span>
      {errors[key] && <span className="mt-1 block text-xs text-brick-red">{errors[key]}</span>}
    </label>
  )
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="grid gap-6 rounded-[32px] bg-white p-6 ring-1 ring-black/5 sm:p-8 lg:grid-cols-[200px_1fr]">
      <div className="flex flex-col items-center gap-4">
        <motion.div key={form.avatarColor} initial={{ scale: 0.8, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring' }}>
          <Avatar collector={{ name: form.firstName || '?', avatarColor: form.avatarColor }} size={120} />
        </motion.div>
        <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label={t('account.avatarColor')}>
          {COLORS.map((c) => (
            <button type="button" key={c} role="radio" aria-checked={form.avatarColor === c} onClick={() => setForm({ ...form, avatarColor: c })} className={clsx('size-7 rounded-full ring-offset-2 transition hover:scale-110', form.avatarColor === c && 'ring-2 ring-ink')} style={{ background: c }} aria-label={c} />
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {field('firstName', t('auth.firstName'))}
        {field('lastName', t('auth.lastName'))}
        <div className="sm:col-span-2">{field('handle', t('account.handle'), <span className="absolute left-4 top-1/2 -translate-y-1/2 text-black/60">@</span>)}</div>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 flex justify-between text-sm font-medium">{t('account.bio')} <span className="text-black/60">{form.bio.length}/300</span></span>
          <textarea className="input min-h-24" maxLength={300} placeholder={t('account.bioPh')} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-sm font-medium">{t('account.emailLang')}</span>
          <select className="input" value={form.lang} onChange={(e) => setForm({ ...form, lang: e.target.value as Lang })}>
            {LANGS.map((l) => <option key={l.code} value={l.code}>{l.native}</option>)}
          </select>
        </label>
        <div className="sm:col-span-2"><button className="btn-primary" disabled={save.isPending}><Pencil size={16} /> {t('account.save')}</button></div>
      </div>
    </form>
  )
}

const EMPTY_ADDRESS = { label: '', fullName: '', phone: '', country: '', city: '', street: '', postalCode: '', preferred: false }

function AddressesTab() {
  const t = useT()
  const qc = useQueryClient()
  const toast = useUi((s) => s.toast)
  const { data } = useQuery({ queryKey: ['addresses'], queryFn: () => api<Address[]>('/me/addresses') })
  const [editing, setEditing] = useState<{ id: number | null; form: typeof EMPTY_ADDRESS } | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const save = useMutation({
    mutationFn: () => editing!.id
      ? api<Address[]>(`/me/addresses/${editing!.id}`, { method: 'PUT', body: editing!.form })
      : api<Address[]>('/me/addresses', { method: 'POST', body: editing!.form }),
    onSuccess: (list) => { qc.setQueryData(['addresses'], list); setEditing(null); setErrors({}); toast(t('account.saved')) },
    onError: (e) => { if (e instanceof ApiError) { setErrors(e.fields); toast(e.message, 'error') } },
  })
  const remove = useMutation({
    mutationFn: (id: number) => api<Address[]>(`/me/addresses/${id}`, { method: 'DELETE' }),
    onSuccess: (list) => qc.setQueryData(['addresses'], list),
  })
  const makeDefault = useMutation({
    mutationFn: (a: Address) => api<Address[]>(`/me/addresses/${a.id}`, { method: 'PUT', body: { ...a, preferred: true } }),
    onSuccess: (list) => qc.setQueryData(['addresses'], list),
  })

  useEffect(() => setErrors({}), [editing?.id])

  if (!data) return <div className="skeleton h-40" />
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <AnimatePresence>
          {data.map((a) => (
            <motion.div key={a.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className={clsx('relative rounded-[28px] bg-white p-5 ring-1', a.preferred ? 'ring-2 ring-ink' : 'ring-black/5')}>
              <div className="flex items-center gap-2">
                <MapPin size={16} />
                <p className="font-display font-bold">{a.label}</p>
                {a.preferred && <span className="chip bg-brick-yellow text-coal">{t('account.default')}</span>}
              </div>
              <p className="mt-2 text-sm text-black/65">{a.fullName} · {a.phone}<br />{a.street}, {a.postalCode} {a.city}, {a.country}</p>
              <div className="mt-4 flex flex-wrap gap-2 text-sm">
                <button className="chip bg-black/5 py-1.5 hover:bg-black/10" onClick={() => setEditing({ id: a.id, form: { ...a } })}><Pencil size={13} /> {t('account.edit')}</button>
                {!a.preferred && <button className="chip bg-black/5 py-1.5 hover:bg-black/10" onClick={() => makeDefault.mutate(a)}>{t('account.makeDefault')}</button>}
                <button className="chip bg-black/5 py-1.5 hover:bg-brick-red hover:text-snow" onClick={() => remove.mutate(a.id)}><Trash2 size={13} /> {t('account.delete')}</button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {!editing && data.length < 10 && (
          <button onClick={() => setEditing({ id: null, form: { ...EMPTY_ADDRESS } })} className="grid min-h-40 place-items-center rounded-[28px] border-2 border-dashed border-black/10 text-sm font-semibold text-black/60 transition hover:border-black/25 hover:text-ink">
            <span className="flex flex-col items-center gap-2"><Plus size={24} /> {t('account.addAddress')}</span>
          </button>
        )}
      </div>
      {data.length === 0 && !editing && <p className="text-sm text-black/60">{t('account.noAddresses')}</p>}
      <AnimatePresence>
        {editing && (
          <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="overflow-hidden">
            <div className="grid gap-4 rounded-[28px] bg-white p-6 ring-1 ring-black/5 sm:grid-cols-2">
              <div className="flex items-center justify-between sm:col-span-2">
                <h3 className="font-display text-lg font-bold">{editing.id ? t('account.editAddress') : t('account.addAddress')}</h3>
                <button type="button" onClick={() => setEditing(null)} className="grid size-9 place-items-center rounded-full hover:bg-black/5" aria-label={t('common.close')}><X size={17} /></button>
              </div>
              {([
                ['label', t('account.addressLabel')], ['fullName', t('checkout.fullName')], ['phone', t('checkout.phone')], ['country', t('checkout.country')],
                ['city', t('checkout.city')], ['postalCode', t('checkout.postal')], ['street', t('checkout.street')],
              ] as const).map(([key, label]) => (
                <label key={key} className={clsx('block', key === 'street' && 'sm:col-span-2')}>
                  <span className="mb-1.5 block text-sm font-medium">{label}</span>
                  <input className={clsx('input', errors[key] && 'border-brick-red')} value={editing.form[key]} placeholder={key === 'label' ? t('account.addressLabelPh') : undefined} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, [key]: e.target.value } })} />
                  {errors[key] && <span className="mt-1 block text-xs text-brick-red">{errors[key]}</span>}
                </label>
              ))}
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input type="checkbox" className="size-4 accent-ink" checked={editing.form.preferred} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, preferred: e.target.checked } })} />
                {t('account.makeDefault')}
              </label>
              <div className="sm:col-span-2"><button className="btn-primary" disabled={save.isPending}>{t('account.save')}</button></div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  )
}

function SecurityTab() {
  const t = useT()
  const toast = useUi((s) => s.toast)
  const user = useAuth((s) => s.user)!
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const save = useMutation({
    mutationFn: () => api('/me/password', { method: 'PUT', body: form }),
    onSuccess: () => { setForm({ currentPassword: '', newPassword: '' }); setErrors({}); toast(t('account.passwordChanged')) },
    onError: (e) => { if (e instanceof ApiError) { setErrors(e.fields); toast(e.message, 'error') } },
  })
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="max-w-lg space-y-4 rounded-[32px] bg-white p-6 ring-1 ring-black/5 sm:p-8">
      <p className="text-sm text-black/60">{t('account.signedInAs', { email: user.email })}</p>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">{t('account.currentPassword')}</span>
        <input type="password" autoComplete="current-password" className="input" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} required />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">{t('account.newPassword')}</span>
        <input type="password" autoComplete="new-password" minLength={8} className={clsx('input', errors.newPassword && 'border-brick-red')} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} required />
        {errors.newPassword && <span className="mt-1 block text-xs text-brick-red">{errors.newPassword}</span>}
      </label>
      <button className="btn-primary" disabled={save.isPending}><KeyRound size={16} /> {t('account.changePassword')}</button>
    </form>
  )
}
