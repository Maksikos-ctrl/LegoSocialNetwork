import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, LoaderCircle, MessagesSquare, Send } from 'lucide-react'
import clsx from 'clsx'
import { api, ApiError } from '../lib/api'
import type { ChatMessage, ChatThread, Conversation } from '../lib/types'
import { formatDateTime } from '../lib/format'
import { onRealtime } from '../lib/realtime'
import { useUi } from '../store/ui'
import { useT } from '../i18n'
import { Avatar } from '../components/Avatar'
import { Seo } from '../components/Seo'

function Thread({ id }: { id: number }) {
  const t = useT()
  const qc = useQueryClient()
  const toast = useUi((s) => s.toast)
  const [text, setText] = useState('')
  const bottom = useRef<HTMLDivElement>(null)
  const thread = useQuery({ queryKey: ['chat', 'thread', id], queryFn: () => api<ChatThread>(`/chat/conversations/${id}`) })

  useEffect(() => onRealtime((event, data) => {
    if (event !== 'message' || (data as ChatMessage).conversationId !== id) return
    qc.setQueryData<ChatThread>(['chat', 'thread', id], (old) => old && { ...old, messages: [...old.messages, data as ChatMessage] })
    // opening the thread marks it read on the server
    api(`/chat/conversations/${id}`).then(() => qc.invalidateQueries({ queryKey: ['chat', 'unread'] })).catch(() => undefined)
  }), [id, qc])

  useEffect(() => {
    qc.invalidateQueries({ queryKey: ['chat', 'unread'] })
    qc.invalidateQueries({ queryKey: ['chat', 'list'] })
  }, [thread.dataUpdatedAt, qc])
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }) }, [thread.data?.messages.length])

  const send = useMutation({
    mutationFn: (body: string) => api<ChatMessage>(`/chat/conversations/${id}/messages`, { method: 'POST', body: { text: body } }),
    onSuccess: (m) => {
      qc.setQueryData<ChatThread>(['chat', 'thread', id], (old) => old && { ...old, messages: [...old.messages, m] })
      qc.invalidateQueries({ queryKey: ['chat', 'list'] })
    },
    onError: (e, body) => { setText(body); toast(e instanceof ApiError ? e.message : t('common.error'), 'error') },
  })

  if (!thread.data) return <div className="grid h-full place-items-center"><LoaderCircle className="animate-spin text-black/30" /></div>
  const th = thread.data
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-black/5 p-4">
        <Link to="/messages" className="grid size-9 place-items-center rounded-full hover:bg-black/5 md:hidden" aria-label={t('chat.back')}><ArrowLeft size={18} /></Link>
        <Link to={`/u/${th.with.handle}`} className="flex items-center gap-3">
          <span className="relative"><Avatar collector={th.with} size={40} />{th.online && <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-brick-green ring-2 ring-white" title={t('chat.online')} />}</span>
          <span><b className="block">{th.with.name}</b><span className="text-xs text-black/60">{th.online ? t('chat.online') : '@' + th.with.handle}</span></span>
        </Link>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-4" aria-live="polite">
        {!th.messages.length && <p className="py-10 text-center text-sm text-black/60">{t('chat.start', { name: th.with.name })}</p>}
        <AnimatePresence initial={false}>
          {th.messages.map((m) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={clsx('flex', m.mine ? 'justify-end' : 'justify-start')}>
              <div className={clsx('max-w-[78%] rounded-3xl px-4 py-2.5 text-sm', m.mine ? 'rounded-br-md bg-ink text-white' : 'rounded-bl-md bg-black/[0.06]')}>
                <p className="whitespace-pre-line break-words">{m.text}</p>
                <p className={clsx('mt-1 text-[10px]', m.mine ? 'text-white/50' : 'text-black/60')}>{formatDateTime(m.sentAt)}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={bottom} />
      </div>
      <form className="flex gap-2 border-t border-black/5 p-3" onSubmit={(e) => { e.preventDefault(); const body = text.trim(); if (body) { setText(''); send.mutate(body) } }}>
        <textarea className="input max-h-32 min-h-12 flex-1 resize-none" rows={1} value={text} maxLength={2000} placeholder={t('chat.placeholder')} aria-label={t('chat.placeholder')}
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit() } }} />
        <button className="btn-primary px-4" disabled={!text.trim()} aria-label={t('chat.send')}><Send size={18} /></button>
      </form>
    </div>
  )
}

export default function Messages() {
  const t = useT()
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)
  const list = useQuery({ queryKey: ['chat', 'list'], queryFn: () => api<Conversation[]>('/chat/conversations') })
  const withHandle = params.get('with')

  useEffect(() => {
    if (!withHandle) return
    api<ChatThread>(`/chat/with/${encodeURIComponent(withHandle)}`, { method: 'POST' })
      .then((th) => navigate(`/messages/${th.id}`, { replace: true }))
      .catch((e) => { toast(e instanceof ApiError ? e.message : t('common.error'), 'error'); navigate('/messages', { replace: true }) })
  }, [withHandle, navigate, toast, t])

  const current = id ? Number(id) : null
  return (
    <div className="mx-auto max-w-6xl px-4 pt-28 sm:px-6">
      <Seo title={t('chat.title')} noindex />
      <h1 className="mb-5 font-display text-3xl font-black">{t('chat.title')}</h1>
      <div className="grid h-[calc(100vh-14rem)] min-h-[420px] overflow-hidden rounded-[32px] bg-white ring-1 ring-black/5 md:grid-cols-[320px_1fr]">
        <aside className={clsx('overflow-y-auto border-r border-black/5', current && 'hidden md:block')}>
          {list.data?.length ? (
            <ul>
              {list.data.map((c) => (
                <li key={c.id}>
                  <Link to={`/messages/${c.id}`} className={clsx('flex items-center gap-3 p-4 transition hover:bg-black/5', current === c.id && 'bg-brick-yellow/15')}>
                    <span className="relative"><Avatar collector={c.with} size={44} />{c.online && <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-brick-green ring-2 ring-white" />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2"><b className="truncate text-sm">{c.with.name}</b><span className="shrink-0 text-[10px] text-black/60">{formatDateTime(c.lastMessageAt)}</span></span>
                      <span className={clsx('block truncate text-sm', c.unread ? 'font-semibold text-ink' : 'text-black/60')}>{c.lastMine && t('chat.you') + ': '}{c.lastText}</span>
                    </span>
                    {c.unread > 0 && <span className="grid size-5 place-items-center rounded-full bg-brick-red text-[10px] font-bold text-white">{c.unread}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="p-6 text-sm text-black/60">{list.isLoading ? '…' : t('chat.empty')}</p>}
        </aside>
        <section className={clsx('min-h-0', !current && 'hidden md:block')}>
          {current ? <Thread key={current} id={current} /> : (
            <div className="grid h-full place-items-center p-8 text-center text-black/60"><span><MessagesSquare size={48} className="mx-auto mb-3 text-black/20" />{t('chat.pick')}</span></div>
          )}
        </section>
      </div>
    </div>
  )
}
