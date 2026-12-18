import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { Camera, MessageCircle, Pencil, Store, UserCheck, UserPlus } from 'lucide-react'
import clsx from 'clsx'
import { api, ApiError } from '../lib/api'
import type { CollectorProfile, SetCard as SetCardType } from '../lib/types'
import { formatDate, formatNumber } from '../lib/format'
import { useAuth } from '../store/auth'
import { useUi } from '../store/ui'
import { Avatar } from '../components/Avatar'
import { Composer, PostGrid } from '../components/Community'
import { SetCard } from '../components/SetCard'
import { CountUp } from '../components/CountUp'
import { Empty } from '../components/Empty'
import { useT } from '../i18n'
import { Seo } from '../components/Seo'

export default function Collector() {
  const t = useT()
  const { handle = '' } = useParams()
  const token = useAuth((s) => s.token)
  const toast = useUi((s) => s.toast)
  const qc = useQueryClient()
  const [tab, setTab] = useState<'posts' | 'collection'>('posts')
  const [composing, setComposing] = useState(false)

  const profile = useQuery({
    queryKey: ['collector', handle, token],
    queryFn: () => api<CollectorProfile>(`/collectors/${handle}`),
  })
  const collection = useQuery({
    queryKey: ['collector', handle, 'collection'],
    queryFn: () => api<{ sets: SetCardType[]; pieces: number }>(`/collectors/${handle}/collection`),
    enabled: tab === 'collection',
  })

  const follow = useMutation({
    mutationFn: (on: boolean) => api<{ followers: number; followedByMe: boolean }>(`/collectors/${handle}/follow`, { method: on ? 'POST' : 'DELETE' }),
    onSuccess: (r) => {
      qc.setQueryData<CollectorProfile>(['collector', handle, token], (p) => (p ? { ...p, followers: r.followers, followedByMe: r.followedByMe } : p))
      qc.invalidateQueries({ queryKey: ['feed'] })
    },
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })

  if (profile.isLoading) return <div className="mx-auto max-w-6xl px-6 pt-32"><div className="skeleton h-56" /></div>
  if (profile.isError || !profile.data) {
    return <div className="pt-32"><Empty title={t('collector.notFound')} action={<Link to="/community" className="btn-primary">{t('nav.community')}</Link>} /></div>
  }
  const p = profile.data

  const stats = [
    { label: t('collector.sets', { count: p.sets }), value: p.sets },
    { label: t('collector.pieces'), value: p.pieces },
    { label: t('collector.followers', { count: p.followers }), value: p.followers },
    { label: t('collector.likes', { count: p.likes }), value: p.likes },
  ]

  return (
    <div className="mx-auto max-w-6xl px-6 pt-32">
      <Seo title={`${p.collector.name} (@${p.collector.handle})`} description={p.bio ?? undefined} path={`/u/${p.collector.handle}`} />
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-[40px] bg-white p-6 ring-1 ring-black/5 sm:p-10">
        <div className="absolute inset-x-0 top-0 h-28" style={{ background: `linear-gradient(120deg, ${p.collector.avatarColor ?? '#ffd500'}, transparent)` }} />
        <div className="relative flex flex-wrap items-end gap-6">
          <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }}>
            <Avatar collector={p.collector} size={112} className="ring-8 ring-white" />
          </motion.div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-black sm:text-4xl">{p.collector.name}</h1>
            <p className="text-black/60">@{p.collector.handle} · {t('collector.since', { date: formatDate(p.joinedAt) })}</p>
            {p.bio && <p className="mt-3 max-w-xl text-black/75">{p.bio}</p>}
            <Link to={`/market/sellers/${p.collector.handle}`} className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-black/60 hover:text-ink hover:underline"><Store size={15} /> {t('market.sellerProfile')}</Link>
          </div>
          {p.me ? (
            <div className="flex gap-2">
              <button className="btn-yellow" onClick={() => setComposing(true)}><Camera size={17} /> {t('community.share')}</button>
              <Link to="/account?tab=profile" className="btn-ghost"><Pencil size={16} /> {t('collector.edit')}</Link>
            </div>
          ) : token ? (
            <div className="flex flex-wrap gap-2">
            <Link to={`/messages?with=${p.collector.handle}`} className="btn-ghost"><MessageCircle size={17} /> {t('chat.write')}</Link>
            <motion.button whileTap={{ scale: 0.94 }} onClick={() => follow.mutate(!p.followedByMe)} disabled={follow.isPending} className={clsx(p.followedByMe ? 'btn-ghost' : 'btn-primary', 'min-w-40')}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={String(p.followedByMe)} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} className="flex items-center gap-2">
                  {p.followedByMe ? <><UserCheck size={17} /> {t('collector.followingBtn')}</> : <><UserPlus size={17} /> {t('collector.follow')}</>}
                </motion.span>
              </AnimatePresence>
            </motion.button>
            </div>
          ) : (
            <Link to="/login" state={{ from: `/u/${handle}` }} className="btn-primary"><UserPlus size={17} /> {t('collector.follow')}</Link>
          )}
        </div>
        <dl className="relative mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-3xl bg-black/[0.03] p-4">
              <dd className="font-display text-2xl font-black"><CountUp to={s.value} /></dd>
              <dt className="text-sm text-black/60">{s.label}</dt>
            </div>
          ))}
        </dl>
      </motion.section>

      <div className="mt-10 inline-flex rounded-full bg-black/5 p-1" role="tablist">
        {(['posts', 'collection'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={clsx('relative rounded-full px-5 py-2 text-sm font-semibold transition', tab === k ? 'text-white' : 'text-black/60 hover:text-ink')}>
            {tab === k && <motion.span layoutId="collector-tab" className="absolute inset-0 rounded-full bg-ink" />}
            <span className="relative">{k === 'posts' ? t('collector.builds', { count: p.posts }) : t('collector.collection')}</span>
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === 'posts' ? (
          <PostGrid filter={{ author: p.collector.handle }} empty={<Empty title={p.me ? t('collector.noPostsMe') : t('collector.noPosts')} />} />
        ) : collection.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton aspect-[3/4]" />)}</div>
        ) : collection.data?.sets.length ? (
          <>
            <p className="mb-5 text-sm text-black/60">{t('collector.collectionSummary', { count: collection.data.sets.length, pieces: formatNumber(collection.data.pieces) })}</p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {collection.data.sets.map((s, i) => <SetCard key={s.id} set={s} index={i} />)}
            </div>
          </>
        ) : (
          <Empty title={t('collector.noSets')} text={p.me ? t('collector.noSetsMe') : undefined} />
        )}
      </div>
      <Composer open={composing} onClose={() => setComposing(false)} />
    </div>
  )
}
