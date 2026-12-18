import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Check, Heart, ListChecks, MessageCircle, Puzzle, ShoppingBag, Trash2 } from 'lucide-react'
import clsx from 'clsx'
import { api } from '../lib/api'
import type { MocDetails } from '../lib/types'
import { formatDate, formatNumber, formatPrice } from '../lib/format'
import { useAuth } from '../store/auth'
import { useCart } from '../store/cart'
import { useUi } from '../store/ui'
import { useT } from '../i18n'
import { Avatar } from '../components/Avatar'
import { Comments } from '../components/Comments'
import { MocCover } from '../components/MocCard'
import { PartSwatch } from '../components/Mosaic'
import { SetImage } from '../components/SetImage'
import { Empty } from '../components/Empty'
import { Seo } from '../components/Seo'

/** Which parts this visitor already has, per MOC, kept in the browser. */
const ownedKey = (slug: string) => `brickhouse-moc-owned-${slug}`

export default function MocPage() {
  const t = useT()
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const token = useAuth((s) => s.token)
  const toast = useUi((s) => s.toast)
  const openCart = useUi((s) => s.setCartOpen)
  const addParts = useCart((s) => s.addParts)
  const { data, isLoading, isError } = useQuery({ queryKey: ['moc', slug], queryFn: () => api<MocDetails>(`/mocs/${slug}`) })
  const [owned, setOwned] = useState<Record<string, number>>(() => {
    try { return JSON.parse(localStorage.getItem(ownedKey(slug)) ?? '{}') } catch { return {} }
  })

  const setHave = (id: number, n: number) => {
    const next = { ...owned, [id]: n }
    setOwned(next)
    localStorage.setItem(ownedKey(slug), JSON.stringify(next))
  }

  const missing = useMemo(() => (data?.parts ?? []).map((p) => ({ part: p, need: Math.max(0, p.quantity - (owned[p.id!] ?? 0)) })).filter((m) => m.need > 0), [data, owned])
  const missingTotal = missing.reduce((s, m) => s + m.need * m.part.unitPrice, 0)
  const missingPieces = missing.reduce((s, m) => s + m.need, 0)

  const like = useMutation({
    mutationFn: (on: boolean) => api<{ likeCount: number; likedByMe: boolean }>(`/mocs/${data!.moc.id}/like`, { method: on ? 'POST' : 'DELETE' }),
    onSuccess: (r) => qc.setQueryData<MocDetails>(['moc', slug], (old) => old && { ...old, moc: { ...old.moc, likeCount: r.likeCount, likedByMe: r.likedByMe } }),
  })
  const remove = useMutation({
    mutationFn: () => api(`/mocs/${data!.moc.id}`, { method: 'DELETE' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['mocs'] }); toast(t('moc.deleted')); navigate('/mocs') },
  })

  if (isLoading) return <div className="mx-auto max-w-7xl px-6 pt-32"><div className="skeleton h-[60vh] rounded-[40px]" /></div>
  if (isError || !data) return <div className="pt-32"><Seo title={t('moc.notFound')} noindex /><Empty title={t('moc.notFound')} action={<Link to="/mocs" className="btn-primary">{t('moc.title')}</Link>} /></div>
  const m = data.moc

  const buyMissing = () => {
    addParts(missing.map(({ part, need }) => ({ partId: part.id!, mocSlug: m.slug, name: `${part.name} · ${part.color}`, partNumber: part.partNumber, colorHex: part.colorHex, unitPrice: part.unitPrice, quantity: need })))
    toast(t('moc.addedParts', { count: missingPieces }))
    openCart(true)
  }

  return (
    <div className="mx-auto max-w-7xl px-6 pt-28">
      <Seo title={m.title} description={(data.description ?? t('moc.metaDescription', { name: m.author.name, count: m.pieces })).slice(0, 160)} path={`/mocs/${m.slug}`}
        jsonLd={{ '@context': 'https://schema.org', '@type': 'CreativeWork', name: m.title, author: { '@type': 'Person', name: m.author.name }, dateCreated: m.createdAt, description: data.description ?? undefined }} />
      <nav className="mb-6 text-sm text-black/60"><Link to="/mocs" className="hover:text-ink">{t('moc.title')}</Link> / <span className="text-ink">{m.title}</span></nav>

      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="overflow-hidden rounded-[40px] bg-[#f6f3ec]">
          <MocCover moc={m} className="aspect-[4/3] h-full w-full" />
        </motion.div>
        <div>
          <span className="chip bg-brick-green/15 text-green-800 dark:text-green-300">{t(`moc.difficulty.${m.difficulty}`)}</span>
          <h1 className="mt-3 font-display text-4xl font-black leading-tight sm:text-5xl">{m.title}</h1>
          <Link to={`/u/${m.author.handle}`} className="mt-4 inline-flex items-center gap-2.5">
            <Avatar collector={m.author} size={36} />
            <span><b className="block text-sm">{m.author.name}</b><span className="text-xs text-black/60">{formatDate(m.createdAt)}</span></span>
          </Link>
          {data.description && <p className="mt-5 whitespace-pre-line leading-relaxed text-black/70">{data.description}</p>}
          <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-white p-3 ring-1 ring-black/5"><dt className="text-xs text-black/60">{t('moc.pieces')}</dt><dd className="font-display text-xl font-bold">{formatNumber(m.pieces)}</dd></div>
            <div className="rounded-2xl bg-white p-3 ring-1 ring-black/5"><dt className="text-xs text-black/60">{t('moc.lots')}</dt><dd className="font-display text-xl font-bold">{m.lots}</dd></div>
            <div className="rounded-2xl bg-white p-3 ring-1 ring-black/5"><dt className="text-xs text-black/60">{t('moc.allParts')}</dt><dd className="font-display text-xl font-bold">{formatPrice(m.partsPrice)}</dd></div>
          </dl>
          {m.baseSet && (
            <Link to={`/sets/${m.baseSet.slug}`} className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-3 text-sm ring-1 ring-black/5 hover:ring-black/20">
              <span className="size-12 shrink-0 rounded-xl bg-[#f6f3ec] p-1"><SetImage src={m.baseSet.imageUrl} alt="" className="h-full w-full" /></span>
              <span>{t('moc.alternateOf')} <b>{m.baseSet.name}</b> ({m.baseSet.setNumber})</span>
            </Link>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <button className="btn-yellow" onClick={buyMissing} disabled={!missing.length}>
              <ShoppingBag size={18} /> {missing.length ? t('moc.buyMissing', { price: formatPrice(missingTotal) }) : t('moc.haveAll')}
            </button>
            <button className={clsx('btn-ghost', m.likedByMe && 'text-brick-red')} onClick={() => token ? like.mutate(!m.likedByMe) : toast(t('community.signInToLike'))} aria-pressed={m.likedByMe}>
              <Heart size={18} className={clsx(m.likedByMe && 'fill-brick-red')} /> {m.likeCount}
            </button>
            {!data.mine && token && <Link to={`/messages?with=${m.author.handle}`} className="btn-ghost"><MessageCircle size={18} /> {t('chat.write')}</Link>}
            {data.mine && <button className="btn-ghost text-brick-red" onClick={() => confirm(t('moc.confirmDelete')) && remove.mutate()}><Trash2 size={18} /> {t('common.remove')}</button>}
          </div>
        </div>
      </div>

      <div className="mt-16 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold"><ListChecks /> {t('moc.partsList')}</h2>
          <p className="mt-1 text-sm text-black/60">{t('moc.partsHint')}</p>
          <div className="mt-5 overflow-x-auto rounded-[28px] bg-white ring-1 ring-black/5">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-black/60">
                <tr><th className="p-3 pl-5">{t('moc.part')}</th><th className="p-3">{t('moc.color')}</th><th className="p-3 text-right">{t('moc.qty')}</th><th className="p-3 text-right">{t('moc.price')}</th><th className="p-3 pr-5 text-right">{t('moc.iHave')}</th></tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {data.parts.map((p) => {
                  const have = owned[p.id!] ?? 0
                  const done = have >= p.quantity
                  return (
                    <tr key={p.id} className={clsx(done && 'bg-brick-green/5')}>
                      <td className="p-3 pl-5"><span className="flex items-center gap-3"><PartSwatch color={p.colorHex} className="size-8 shrink-0" /><span><b className="block">{p.name}</b><span className="text-xs text-black/60">#{p.partNumber}</span></span></span></td>
                      <td className="p-3 text-black/70">{p.color}</td>
                      <td className="p-3 text-right tabular-nums">{p.quantity}</td>
                      <td className="p-3 text-right tabular-nums text-black/60">{formatPrice(p.unitPrice)}</td>
                      <td className="p-3 pr-5 text-right">
                        <span className="inline-flex items-center gap-1">
                          <input type="number" min={0} max={p.quantity} value={have} onChange={(e) => setHave(p.id!, Math.max(0, Math.min(p.quantity, Number(e.target.value) || 0)))}
                            className="w-16 rounded-lg bg-black/5 px-2 py-1 text-right tabular-nums" aria-label={t('moc.iHaveOf', { name: p.name, color: p.color })} />
                          <button onClick={() => setHave(p.id!, done ? 0 : p.quantity)} className={clsx('grid size-7 place-items-center rounded-lg transition', done ? 'bg-brick-green text-white' : 'bg-black/5 text-black/60 hover:text-ink')} aria-label={t('moc.haveAllOf', { name: p.name })} aria-pressed={done}>
                            <Check size={15} />
                          </button>
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 flex items-center gap-2 text-sm text-black/60"><Puzzle size={16} /> {t('moc.missingSummary', { count: missingPieces, price: formatPrice(missingTotal) })}</p>
        </section>
        <section>
          <h2 className="font-display text-2xl font-bold">{t('moc.instructions')}</h2>
          {data.steps.length ? (
            <ol className="mt-5 space-y-3">
              {data.steps.map((s, i) => (
                <li key={i} className="flex gap-4 rounded-[24px] bg-white p-4 ring-1 ring-black/5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brick-yellow font-display font-black">{i + 1}</span>
                  <p className="whitespace-pre-line pt-1.5 text-sm leading-relaxed text-black/75">{s}</p>
                </li>
              ))}
            </ol>
          ) : <p className="mt-4 text-sm text-black/60">{t('moc.noSteps')}</p>}
        </section>
      </div>

      <div className="mt-16 max-w-3xl"><Comments type="moc" id={m.id} /></div>
    </div>
  )
}
