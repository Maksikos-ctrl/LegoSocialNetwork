import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { LoaderCircle, Send, Trash2 } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import type { CommentItem, CommentTarget } from '../lib/types'
import { useAuth } from '../store/auth'
import { useUi } from '../store/ui'
import { useT } from '../i18n'
import { formatDateTime } from '../lib/format'
import { Avatar } from './Avatar'

/** Comments under a build photo, a MOC or a marketplace listing. */
export function Comments({ type, id, compact = false }: { type: CommentTarget; id: number; compact?: boolean }) {
  const t = useT()
  const user = useAuth((s) => s.user)
  const toast = useUi((s) => s.toast)
  const qc = useQueryClient()
  const [text, setText] = useState('')
  const key = ['comments', type, id]
  const list = useQuery({ queryKey: key, queryFn: () => api<CommentItem[]>(`/comments/${type}/${id}`) })

  const add = useMutation({
    mutationFn: () => api<CommentItem>(`/comments/${type}/${id}`, { method: 'POST', body: { text: text.trim() } }),
    onSuccess: (c) => {
      setText('')
      qc.setQueryData<CommentItem[]>(key, (old) => [...(old ?? []), c])
      qc.invalidateQueries({ queryKey: type === 'post' ? ['feed'] : type === 'moc' ? ['mocs'] : ['listings'] })
    },
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })
  const remove = useMutation({
    mutationFn: (cid: number) => api(`/comments/${cid}`, { method: 'DELETE' }),
    onSuccess: (_, cid) => qc.setQueryData<CommentItem[]>(key, (old) => old?.filter((c) => c.id !== cid)),
  })

  return (
    <section aria-label={t('comments.title')}>
      {!compact && <h2 className="font-display text-2xl font-bold">{t('comments.title')} <span className="text-black/35">{list.data?.length ?? ''}</span></h2>}
      <ul className={compact ? 'space-y-3' : 'mt-5 space-y-4'}>
        <AnimatePresence initial={false}>
          {list.data?.map((c) => (
            <motion.li key={c.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="flex gap-3">
              <Link to={`/u/${c.author.handle}`} aria-hidden tabIndex={-1}><Avatar collector={c.author} size={compact ? 28 : 36} /></Link>
              <div className="min-w-0 flex-1 rounded-2xl bg-black/[0.04] px-4 py-2.5">
                <div className="flex items-baseline gap-2">
                  <Link to={`/u/${c.author.handle}`} className="text-sm font-semibold hover:underline">{c.author.name}</Link>
                  <span className="text-xs text-black/60">{formatDateTime(c.createdAt)}</span>
                  {c.mine && (
                    <button onClick={() => remove.mutate(c.id)} className="ml-auto text-black/30 hover:text-brick-red" aria-label={t('comments.delete')}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                <p className="mt-0.5 whitespace-pre-line break-words text-sm leading-relaxed text-black/80">{c.text}</p>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {list.data && !list.data.length && !compact && <p className="mt-4 text-sm text-black/60">{t('comments.empty')}</p>}
      {user ? (
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) add.mutate() }}>
          <input className="input flex-1" value={text} maxLength={1000} onChange={(e) => setText(e.target.value)}
            placeholder={t('comments.placeholder')} aria-label={t('comments.placeholder')} />
          <button className="btn-primary px-4" disabled={!text.trim() || add.isPending} aria-label={t('comments.send')}>
            {add.isPending ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </form>
      ) : (
        <p className="mt-4 text-sm text-black/60"><Link to="/login" className="font-semibold underline">{t('nav.signIn')}</Link> {t('comments.signIn')}</p>
      )}
    </section>
  )
}
