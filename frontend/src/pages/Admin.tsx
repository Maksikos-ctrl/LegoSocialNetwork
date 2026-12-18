import { useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Ban, LayoutDashboard, LoaderCircle, Package, Pencil, Plus, Search, Shield, Trash2, Users, X } from 'lucide-react'
import clsx from 'clsx'
import { api, ApiError } from '../lib/api'
import type { AdminOrderRow, AdminStats, AdminUserRow, Kpi, OrderStatus, Page, SetCard, SetEdit } from '../lib/types'
import { formatDate, formatDateTime, formatNumber, formatPrice } from '../lib/format'
import { useAuth } from '../store/auth'
import { useUi } from '../store/ui'
import { useThemes } from '../lib/queries'
import { useT } from '../i18n'
import { BarList, TimeChart } from '../components/admin/Charts'
import { StatusBadge, ORDER_LABELS } from './OrderPage'
import { SetImage } from '../components/SetImage'
import { Seo } from '../components/Seo'

const TABS = [
  { key: 'dashboard', icon: LayoutDashboard, label: 'admin.tab.dashboard' },
  { key: 'orders', icon: Package, label: 'admin.tab.orders' },
  { key: 'sets', icon: Shield, label: 'admin.tab.sets' },
  { key: 'users', icon: Users, label: 'admin.tab.users' },
] as const
const STATUSES: OrderStatus[] = ['PENDING_PAYMENT', 'PAID', 'ASSEMBLING', 'SHIPPED', 'DELIVERED', 'CANCELLED']

function useDebounced(value: string, ms = 300) {
  const [v, setV] = useState(value)
  useEffect(() => { const id = setTimeout(() => setV(value), ms); return () => clearTimeout(id) }, [value, ms])
  return v
}

function KpiTile({ label, kpi, format }: { label: string; kpi: Kpi; format: (v: number) => string }) {
  const t = useT()
  const up = (kpi.change ?? 0) >= 0
  return (
    <div className="rounded-[24px] bg-white p-5 ring-1 ring-black/5">
      <p className="text-sm text-black/60">{label}</p>
      <p className="mt-1 font-display text-3xl font-black tabular-nums">{format(kpi.value)}</p>
      {kpi.change == null ? <p className="mt-1 text-xs text-black/60">{t('admin.noCompare')}</p> : (
        <p className={clsx('mt-1 flex items-center gap-1 text-xs font-semibold', up ? 'text-brick-green' : 'text-brick-red')}>
          {up ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{up ? '+' : ''}{kpi.change.toFixed(1)}% <span className="font-normal text-black/60">{t('admin.vsPrevious')}</span>
        </p>
      )}
    </div>
  )
}

function Dashboard() {
  const t = useT()
  const [days, setDays] = useState(30)
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  const { data: s } = useQuery({ queryKey: ['admin-stats', days], queryFn: () => api<AdminStats>('/admin/stats', { query: { days, tz } }), placeholderData: keepPreviousData })
  if (!s) return <div className="grid gap-4 md:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-28 rounded-[24px]" />)}</div>
  const money = (v: number) => formatPrice(v, 0)
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <div className="inline-flex rounded-full bg-black/5 p-1" role="tablist" aria-label={t('admin.period')}>
          {[7, 30, 90].map((d) => (
            <button key={d} role="tab" aria-selected={days === d} onClick={() => setDays(d)}
              className={clsx('rounded-full px-4 py-1.5 text-sm font-semibold', days === d ? 'bg-ink text-white' : 'text-black/60')}>{t('admin.days', { count: d })}</button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label={t('admin.revenue')} kpi={s.revenue} format={money} />
        <KpiTile label={t('admin.orders')} kpi={s.orders} format={formatNumber} />
        <KpiTile label={t('admin.avgOrder')} kpi={s.averageOrder} format={(v) => formatPrice(v)} />
        <KpiTile label={t('admin.newCustomers')} kpi={s.newCustomers} format={formatNumber} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <section className="rounded-[28px] bg-white p-5 ring-1 ring-black/5">
          <h2 className="font-display text-lg font-bold">{t('admin.revenueByDay')}</h2>
          <TimeChart data={s.series.map((p) => ({ date: p.date, value: p.revenue }))} label={t('admin.revenueByDay')} tableLabel={t('admin.asTable')} format={(v) => formatPrice(v)} />
        </section>
        <section className="rounded-[28px] bg-white p-5 ring-1 ring-black/5">
          <h2 className="font-display text-lg font-bold">{t('admin.ordersByDay')}</h2>
          <TimeChart kind="bar" data={s.series.map((p) => ({ date: p.date, value: p.orders }))} label={t('admin.ordersByDay')} tableLabel={t('admin.asTable')} format={formatNumber} />
        </section>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-[28px] bg-white p-5 ring-1 ring-black/5">
          <h2 className="mb-4 font-display text-lg font-bold">{t('admin.byTheme')}</h2>
          {s.themes.length ? <BarList rows={s.themes.slice(0, 8).map((th) => ({ label: th.theme === 'MOC parts' ? t('admin.mocParts') : th.theme, value: th.revenue }))} format={money} /> : <p className="text-sm text-black/60">{t('admin.noSales')}</p>}
        </section>
        <section className="rounded-[28px] bg-white p-5 ring-1 ring-black/5">
          <h2 className="mb-4 font-display text-lg font-bold">{t('admin.topSets')}</h2>
          <ol className="space-y-2">
            {s.topSets.map((ts, i) => (
              <li key={ts.slug ?? 'parts'} className="flex items-center gap-3 text-sm">
                <span className="w-4 text-xs font-bold text-black/35">{i + 1}</span>
                <span className="size-10 shrink-0 rounded-xl bg-[#f6f3ec] p-1"><SetImage src={ts.imageUrl} alt="" className="h-full w-full" /></span>
                <span className="min-w-0 flex-1">{ts.slug ? <Link to={`/sets/${ts.slug}`} className="block truncate font-semibold hover:underline">{ts.name}</Link> : <b className="block">{t('admin.mocParts')}</b>}
                  <span className="text-xs text-black/60">{t('admin.sold', { count: ts.quantity })}</span></span>
                <span className="font-semibold tabular-nums">{money(ts.revenue)}</span>
              </li>
            ))}
          </ol>
          {!s.topSets.length && <p className="text-sm text-black/60">{t('admin.noSales')}</p>}
        </section>
        <section className="space-y-4">
          <div className="rounded-[28px] bg-white p-5 ring-1 ring-black/5">
            <h2 className="mb-3 font-display text-lg font-bold">{t('admin.byStatus')}</h2>
            <ul className="space-y-2">
              {STATUSES.map((st) => (
                <li key={st} className="flex items-center justify-between text-sm"><StatusBadge status={st} /><span className="font-semibold tabular-nums">{s.byStatus[st] ?? 0}</span></li>
              ))}
            </ul>
          </div>
          <div className="rounded-[28px] bg-white p-5 ring-1 ring-black/5">
            <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><AlertTriangle size={18} className="text-amber-500" /> {t('admin.lowStock')}</h2>
            {s.lowStock.length ? (
              <ul className="space-y-1.5 text-sm">{s.lowStock.map((ls) => <li key={ls.id} className="flex justify-between gap-2"><span className="truncate">{ls.name}</span><b className={clsx('tabular-nums', ls.stock === 0 && 'text-brick-red')}>{ls.stock}</b></li>)}</ul>
            ) : <p className="text-sm text-black/60">{t('admin.stockOk')}</p>}
          </div>
          <p className="px-2 text-sm text-black/60">{t('admin.community', { users: s.totalUsers, deals: s.pendingDeals })}</p>
        </section>
      </div>
    </div>
  )
}

function Orders() {
  const t = useT()
  const qc = useQueryClient()
  const toast = useUi((s) => s.toast)
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const dq = useDebounced(q)
  const { data } = useQuery({ queryKey: ['admin-orders', status, dq, page], queryFn: () => api<Page<AdminOrderRow>>('/admin/orders', { query: { status, q: dq, page, size: 20 } }), placeholderData: keepPreviousData })
  const move = useMutation({
    mutationFn: ({ number, status }: { number: string; status: OrderStatus }) => api(`/admin/orders/${number}/status`, { method: 'PUT', body: { status } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-orders'] }); qc.invalidateQueries({ queryKey: ['admin-stats'] }); toast(t('admin.saved')) },
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <label className="relative min-w-60 flex-1"><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-black/35" />
          <input className="input pl-10" value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} placeholder={t('admin.searchOrders')} aria-label={t('admin.searchOrders')} /></label>
        <select className="input w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }} aria-label={t('admin.status')}>
          <option value="">{t('admin.allStatuses')}</option>
          {STATUSES.map((s) => <option key={s} value={s}>{t(ORDER_LABELS[s])}</option>)}
        </select>
      </div>
      <div className="mt-4 overflow-x-auto rounded-[24px] bg-white ring-1 ring-black/5">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wider text-black/60">
            <tr><th className="p-3 pl-5">{t('admin.order')}</th><th className="p-3">{t('admin.customer')}</th><th className="p-3">{t('admin.date')}</th><th className="p-3 text-right">{t('admin.items')}</th><th className="p-3 text-right">{t('common.total')}</th><th className="p-3 pr-5">{t('admin.status')}</th></tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {data?.content.map((o) => (
              <tr key={o.number}>
                <td className="p-3 pl-5 font-semibold">{o.number}</td>
                <td className="p-3"><span className="block">{o.customer}</span><span className="text-xs text-black/60">{o.email}</span></td>
                <td className="p-3 text-black/60">{formatDateTime(o.createdAt)}</td>
                <td className="p-3 text-right tabular-nums">{o.items}</td>
                <td className="p-3 text-right font-semibold tabular-nums">{formatPrice(o.total)}</td>
                <td className="p-3 pr-5">
                  <select className="rounded-full bg-black/5 px-3 py-1.5 text-xs font-semibold" value={o.status} disabled={o.status === 'CANCELLED' || o.status === 'DELIVERED' || move.isPending}
                    onChange={(e) => { const next = e.target.value as OrderStatus; if (next !== 'CANCELLED' || confirm(t('admin.confirmCancel', { number: o.number }))) move.mutate({ number: o.number, status: next }) }}
                    aria-label={t('admin.statusOf', { number: o.number })}>
                    {STATUSES.map((s) => <option key={s} value={s}>{t(ORDER_LABELS[s])}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && !data.content.length && <p className="p-6 text-center text-sm text-black/60">{t('admin.nothing')}</p>}
      </div>
      <Pager page={page} total={data?.totalPages ?? 0} onPage={setPage} />
    </div>
  )
}

function Pager({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  const t = useT()
  if (total <= 1) return null
  return (
    <div className="mt-4 flex items-center justify-center gap-3 text-sm">
      <button className="btn-ghost py-2" disabled={page === 0} onClick={() => onPage(page - 1)}>←</button>
      <span>{t('admin.page', { page: page + 1, total })}</span>
      <button className="btn-ghost py-2" disabled={page + 1 >= total} onClick={() => onPage(page + 1)}>→</button>
    </div>
  )
}

const EMPTY_SET: SetEdit = { id: null, setNumber: '', name: '', themeSlug: '', releaseYear: new Date().getFullYear(), pieces: 0, minifigs: 0, ageMin: 8, price: 0, oldPrice: null, stock: 0, imageUrl: '', description: '', featured: false, exclusive: false }

function SetEditor({ initial, onClose }: { initial: SetEdit; onClose: () => void }) {
  const t = useT()
  const qc = useQueryClient()
  const toast = useUi((s) => s.toast)
  const themes = useThemes()
  const [f, setF] = useState<SetEdit>(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = <K extends keyof SetEdit>(k: K, v: SetEdit[K]) => setF((x) => ({ ...x, [k]: v }))
  const save = useMutation({
    mutationFn: () => {
      const body = { ...f, oldPrice: f.oldPrice || null, imageUrl: f.imageUrl || null, description: f.description || null }
      return f.id ? api<SetCard>(`/admin/sets/${f.id}`, { method: 'PUT', body }) : api<SetCard>('/admin/sets', { method: 'POST', body })
    },
    onSuccess: () => { toast(t('admin.saved')); qc.invalidateQueries(); onClose() },
    onError: (e) => { if (e instanceof ApiError) { setErrors(e.fields); toast(e.message, 'error') } },
  })
  const num = (k: keyof SetEdit, label: string, step = '1') => (
    <label className="block text-sm"><span className="mb-1 block font-semibold">{label}</span>
      <input type="number" step={step} className={clsx('input', errors[k] && 'ring-2 ring-brick-red')} value={(f[k] as number | null) ?? ''} onChange={(e) => set(k, (e.target.value === '' ? null : Number(e.target.value)) as never)} /></label>
  )
  return (
    <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.form role="dialog" aria-modal aria-label={f.id ? t('admin.editSet') : t('admin.newSet')} onClick={(e) => e.stopPropagation()}
        initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
        onSubmit={(e) => { e.preventDefault(); save.mutate() }}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[32px] bg-paper p-6 shadow-2xl">
        <div className="flex items-center justify-between"><h2 className="font-display text-xl font-bold">{f.id ? t('admin.editSet') : t('admin.newSet')}</h2>
          <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full hover:bg-black/5" aria-label={t('common.close')}><X size={18} /></button></div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm"><span className="mb-1 block font-semibold">{t('admin.setNumber')}</span><input className="input" value={f.setNumber} onChange={(e) => set('setNumber', e.target.value)} required /></label>
          <label className="block text-sm"><span className="mb-1 block font-semibold">{t('admin.theme')}</span>
            <select className="input" value={f.themeSlug} onChange={(e) => set('themeSlug', e.target.value)} required><option value="" />{themes.data?.map((th) => <option key={th.slug} value={th.slug}>{th.name}</option>)}</select></label>
          <label className="block text-sm sm:col-span-2"><span className="mb-1 block font-semibold">{t('admin.name')}</span><input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} required /></label>
          {num('price', t('admin.price'), '0.01')}{num('oldPrice', t('admin.oldPrice'), '0.01')}
          {num('stock', t('admin.stock'))}{num('pieces', t('admin.pieces'))}
          {num('minifigs', t('admin.minifigs'))}{num('ageMin', t('admin.ageMin'))}
          {num('releaseYear', t('admin.year'))}
          <label className="block text-sm"><span className="mb-1 block font-semibold">{t('admin.imageUrl')}</span><input className="input" value={f.imageUrl ?? ''} onChange={(e) => set('imageUrl', e.target.value)} /></label>
          <label className="block text-sm sm:col-span-2"><span className="mb-1 block font-semibold">{t('admin.description')}</span><textarea className="input min-h-24" value={f.description ?? ''} onChange={(e) => set('description', e.target.value)} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.featured} onChange={(e) => set('featured', e.target.checked)} /> {t('admin.featured')}</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.exclusive} onChange={(e) => set('exclusive', e.target.checked)} /> {t('common.exclusive')}</label>
        </div>
        <p className="mt-4 text-xs text-black/60">{t('admin.alertsHint')}</p>
        <button className="btn-yellow mt-4 w-full py-3.5" disabled={save.isPending}>{save.isPending && <LoaderCircle size={18} className="animate-spin" />} {t('admin.save')}</button>
      </motion.form>
    </motion.div>
  )
}

function Sets() {
  const t = useT()
  const qc = useQueryClient()
  const toast = useUi((s) => s.toast)
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState<SetEdit | null>(null)
  const dq = useDebounced(q)
  const { data } = useQuery({ queryKey: ['admin-sets', dq, page], queryFn: () => api<Page<SetCard>>('/sets', { query: { q: dq, page, size: 20, sort: 'newest' } }), placeholderData: keepPreviousData })
  const open = async (id: number) => setEditing(await api<SetEdit>(`/admin/sets/${id}`))
  const remove = useMutation({
    mutationFn: (id: number) => api(`/admin/sets/${id}`, { method: 'DELETE' }),
    onSuccess: () => { qc.invalidateQueries(); toast(t('admin.deleted')) },
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <label className="relative min-w-60 flex-1"><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-black/35" />
          <input className="input pl-10" value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} placeholder={t('nav.search')} aria-label={t('nav.search')} /></label>
        <button className="btn-primary" onClick={() => setEditing(EMPTY_SET)}><Plus size={18} /> {t('admin.newSet')}</button>
      </div>
      <div className="mt-4 overflow-x-auto rounded-[24px] bg-white ring-1 ring-black/5">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wider text-black/60"><tr><th className="p-3 pl-5">{t('admin.name')}</th><th className="p-3">{t('admin.theme')}</th><th className="p-3 text-right">{t('admin.price')}</th><th className="p-3 text-right">{t('admin.stock')}</th><th className="p-3 pr-5" /></tr></thead>
          <tbody className="divide-y divide-black/5">
            {data?.content.map((s) => (
              <tr key={s.id}>
                <td className="p-3 pl-5"><span className="flex items-center gap-3"><span className="size-10 shrink-0 rounded-lg bg-[#f6f3ec] p-0.5"><SetImage src={s.imageUrl} alt="" className="h-full w-full" /></span><span><b className="block">{s.name}</b><span className="text-xs text-black/60">{s.setNumber}</span></span></span></td>
                <td className="p-3 text-black/60">{s.theme.name}</td>
                <td className="p-3 text-right tabular-nums">{formatPrice(s.price)}{s.oldPrice && <span className="block text-xs text-black/60 line-through">{formatPrice(s.oldPrice)}</span>}</td>
                <td className={clsx('p-3 text-right font-semibold tabular-nums', s.stock <= 5 && 'text-brick-red')}>{s.stock}</td>
                <td className="p-3 pr-5">
                  <span className="flex justify-end">
                  <button className="grid size-9 place-items-center rounded-full hover:bg-black/5" onClick={() => open(s.id)} aria-label={t('admin.editSet')}><Pencil size={16} /></button>
                  <button className="grid size-9 place-items-center rounded-full text-black/60 hover:bg-black/5 hover:text-brick-red" onClick={() => confirm(t('admin.confirmDelete', { name: s.name })) && remove.mutate(s.id)} aria-label={t('common.remove')}><Trash2 size={16} /></button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={data?.totalPages ?? 0} onPage={setPage} />
      <AnimatePresence>{editing && <SetEditor initial={editing} onClose={() => setEditing(null)} />}</AnimatePresence>
    </div>
  )
}

function UsersTab() {
  const t = useT()
  const qc = useQueryClient()
  const toast = useUi((s) => s.toast)
  const me = useAuth((s) => s.user)
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const dq = useDebounced(q)
  const { data } = useQuery({ queryKey: ['admin-users', dq, page], queryFn: () => api<Page<AdminUserRow>>('/admin/users', { query: { q: dq, page, size: 20 } }), placeholderData: keepPreviousData })
  const change = useMutation({
    mutationFn: ({ id, body }: { id: number; body: { role?: string; blocked?: boolean } }) => api<AdminUserRow>(`/admin/users/${id}`, { method: 'PATCH', body }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); toast(t('admin.saved')) },
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })
  return (
    <div>
      <label className="relative block"><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-black/35" />
        <input className="input pl-10" value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} placeholder={t('admin.searchUsers')} aria-label={t('admin.searchUsers')} /></label>
      <div className="mt-4 overflow-x-auto rounded-[24px] bg-white ring-1 ring-black/5">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wider text-black/60"><tr><th className="p-3 pl-5">{t('admin.customer')}</th><th className="p-3">{t('admin.joined')}</th><th className="p-3 text-right">{t('admin.orders')}</th><th className="p-3 text-right">{t('admin.spent')}</th><th className="p-3">{t('admin.role')}</th><th className="p-3 pr-5" /></tr></thead>
          <tbody className="divide-y divide-black/5">
            {data?.content.map((u) => (
              <tr key={u.id} className={clsx(u.blocked && 'opacity-60')}>
                <td className="p-3 pl-5"><Link to={`/u/${u.handle}`} className="block font-semibold hover:underline">{u.name}</Link><span className="text-xs text-black/60">{u.email}</span></td>
                <td className="p-3 text-black/60">{formatDate(u.createdAt)}</td>
                <td className="p-3 text-right tabular-nums">{u.orders}</td>
                <td className="p-3 text-right tabular-nums">{formatPrice(u.spent)}</td>
                <td className="p-3">
                  <select className="rounded-full bg-black/5 px-3 py-1.5 text-xs font-semibold" value={u.role} disabled={u.id === me?.id}
                    onChange={(e) => change.mutate({ id: u.id, body: { role: e.target.value } })} aria-label={t('admin.roleOf', { name: u.name })}>
                    <option value="USER">{t('admin.roleUser')}</option><option value="ADMIN">{t('admin.roleAdmin')}</option>
                  </select>
                </td>
                <td className="p-3 pr-5 text-right">
                  {u.id !== me?.id && (
                    <button className={clsx('chip py-1.5', u.blocked ? 'bg-brick-red text-white' : 'bg-black/5 hover:bg-black/10')} onClick={() => change.mutate({ id: u.id, body: { blocked: !u.blocked } })}>
                      <Ban size={12} /> {u.blocked ? t('admin.unblock') : t('admin.block')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={data?.totalPages ?? 0} onPage={setPage} />
    </div>
  )
}

export default function Admin() {
  const t = useT()
  const user = useAuth((s) => s.user)
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') ?? 'dashboard') as (typeof TABS)[number]['key']
  if (user && user.role !== 'ADMIN') return <Navigate to="/" replace />
  return (
    <div className="mx-auto max-w-7xl px-6 pt-28">
      <Seo title={t('admin.title')} noindex />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl font-black">{t('admin.title')}</h1>
        <nav className="inline-flex flex-wrap rounded-full bg-black/5 p-1" aria-label={t('admin.title')}>
          {TABS.map(({ key, icon: Icon, label }) => (
            <button key={key} onClick={() => setParams({ tab: key })} aria-current={tab === key ? 'page' : undefined}
              className={clsx('relative flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition', tab === key ? 'text-white' : 'text-black/60 hover:text-ink')}>
              {tab === key && <motion.span layoutId="admin-tab" className="absolute inset-0 rounded-full bg-ink" />}
              <Icon size={16} className="relative" /><span className="relative">{t(label)}</span>
            </button>
          ))}
        </nav>
      </div>
      <div className="mt-8">
        {tab === 'orders' ? <Orders /> : tab === 'sets' ? <Sets /> : tab === 'users' ? <UsersTab /> : <Dashboard />}
      </div>
    </div>
  )
}
