import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Camera, Trophy, Users } from 'lucide-react'
import clsx from 'clsx'
import { api } from '../lib/api'
import type { TopCollector } from '../lib/types'
import { formatNumber } from '../lib/format'
import { useAuth } from '../store/auth'
import { Avatar } from '../components/Avatar'
import { Composer, PostGrid } from '../components/Community'
import { Empty } from '../components/Empty'
import { useT } from '../i18n'
import { Seo } from '../components/Seo'

export default function Community() {
  const t = useT()
  const user = useAuth((s) => s.user)
  const [scope, setScope] = useState<'all' | 'following'>('all')
  const [composing, setComposing] = useState(false)
  const top = useQuery({ queryKey: ['top-collectors'], queryFn: () => api<TopCollector[]>('/collectors/top', { query: { limit: 8 } }) })

  return (
    <div className="mx-auto max-w-7xl px-6 pt-32">
      <Seo title={t('nav.community')} description={t('seo.community')} path="/community" />
      <div className="relative overflow-hidden rounded-[40px] bg-brick-blue p-8 text-snow sm:p-12">
        <div className="studs absolute inset-0 opacity-30 invert" />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] opacity-70">{t('community.eyebrow')}</p>
          <h1 className="mt-3 font-display text-4xl font-black leading-tight sm:text-6xl">{t('community.title')}</h1>
          <p className="mt-4 text-lg opacity-80">{t('community.text')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {user ? (
              <button className="btn-yellow" onClick={() => setComposing(true)}><Camera size={18} /> {t('community.share')}</button>
            ) : (
              <Link to="/register" state={{ from: '/community' }} className="btn-yellow">{t('community.join')}</Link>
            )}
            {user && <Link to={`/u/${user.handle}`} className="btn rounded-full bg-white/15 text-snow ring-1 ring-white/25 hover:bg-white/25">{t('community.myProfile')}</Link>}
          </div>
        </motion.div>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_300px]">
        <div>
          {user && (
            <div className="mb-6 inline-flex rounded-full bg-black/5 p-1" role="tablist">
              {(['all', 'following'] as const).map((s) => (
                <button key={s} role="tab" aria-selected={scope === s} onClick={() => setScope(s)} className={clsx('relative rounded-full px-5 py-2 text-sm font-semibold transition', scope === s ? 'text-white' : 'text-black/60 hover:text-ink')}>
                  {scope === s && <motion.span layoutId="feed-scope" className="absolute inset-0 rounded-full bg-ink" />}
                  <span className="relative">{t(s === 'all' ? 'community.all' : 'community.following')}</span>
                </button>
              ))}
            </div>
          )}
          <PostGrid
            filter={{ scope }}
            empty={
              <Empty
                title={scope === 'following' ? t('community.followingEmpty') : t('community.empty')}
                text={scope === 'following' ? t('community.followingEmptyText') : t('community.emptyText')}
                action={user ? <button className="btn-primary" onClick={() => setComposing(true)}><Camera size={18} /> {t('community.share')}</button> : undefined}
              />
            }
          />
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-[28px] bg-white p-5 ring-1 ring-black/5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold"><Trophy size={18} className="text-amber-500" /> {t('community.top')}</h2>
            {top.data?.length ? (
              <ol className="mt-4 space-y-1">
                {top.data.map((c, i) => (
                  <motion.li key={c.collector.handle} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                    <Link to={`/u/${c.collector.handle}`} className="flex items-center gap-3 rounded-2xl p-2 transition hover:bg-black/5">
                      <span className="w-4 text-center text-xs font-bold text-black/35">{i + 1}</span>
                      <Avatar collector={c.collector} size={36} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{c.collector.name}</span>
                        <span className="block text-xs text-black/60">@{c.collector.handle}</span>
                      </span>
                      <span className="text-right text-xs text-black/60">
                        <b className="block font-display text-sm text-ink">{formatNumber(c.sets)}</b>
                        {t('community.setsShort', { count: c.sets })}
                      </span>
                    </Link>
                  </motion.li>
                ))}
              </ol>
            ) : (
              <p className="mt-3 flex items-start gap-2 text-sm text-black/60"><Users size={16} className="mt-0.5 shrink-0" /> {t('community.topEmpty')}</p>
            )}
          </div>
        </aside>
      </div>
      <Composer open={composing} onClose={() => setComposing(false)} />
    </div>
  )
}
