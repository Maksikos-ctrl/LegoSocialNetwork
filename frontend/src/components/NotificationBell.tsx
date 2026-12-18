import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { Bell, MessageCircle } from 'lucide-react'
import clsx from 'clsx'
import { api } from '../lib/api'
import type { AppNotification, Inbox } from '../lib/types'
import { translate, useT, type Lang, type MessageKey } from '../i18n'
import { useAuth } from '../store/auth'
import { formatDateTime } from '../lib/format'
import { Avatar } from './Avatar'

export function notificationText(n: AppNotification, lang?: Lang) {
  const name = n.actor?.name ?? 'BrickHouse'
  const subject = n.subject || translate('notify.yourBuild', undefined, lang)
  return translate(`notify.${n.type}` as MessageKey, { name, subject }, lang)
}

function Badge({ count }: { count: number }) {
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
          className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-brick-red px-1 text-[10px] font-bold text-white">
          {count > 99 ? '99+' : count}
        </motion.span>
      )}
    </AnimatePresence>
  )
}

/** Chat and notification icons for the header, with unread counts that update live. */
export function NotificationBell() {
  const t = useT()
  const token = useAuth((s) => s.token)
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  const inbox = useQuery({ queryKey: ['notifications'], queryFn: () => api<Inbox>('/notifications'), enabled: !!token, refetchInterval: 120_000 })
  const chat = useQuery({ queryKey: ['chat', 'unread'], queryFn: () => api<{ unread: number }>('/chat/unread'), enabled: !!token, refetchInterval: 120_000 })
  const readAll = useMutation({
    mutationFn: () => api<Inbox>('/notifications/read', { method: 'POST' }),
    onSuccess: (data) => qc.setQueryData(['notifications'], data),
  })

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])

  if (!token) return null
  const unread = inbox.data?.unread ?? 0

  return (
    <>
      <Link to="/messages" className="relative hidden size-10 sm:grid place-items-center rounded-full transition hover:bg-black/5" aria-label={t('chat.title')} title={t('chat.title')}>
        <MessageCircle size={20} />
        <Badge count={chat.data?.unread ?? 0} />
      </Link>
      <div ref={box} className="relative">
        <button
          onClick={() => { setOpen((o) => !o); if (!open && unread) readAll.mutate() }}
          className="relative grid size-10 place-items-center rounded-full transition hover:bg-black/5"
          aria-label={t('notify.title')} aria-expanded={open} title={t('notify.title')}
        >
          <motion.span key={unread} animate={unread ? { rotate: [0, -18, 14, -8, 0] } : undefined} transition={{ duration: 0.6 }}>
            <Bell size={20} />
          </motion.span>
          <Badge count={unread} />
        </button>
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.97 }}
              className="absolute right-0 top-12 z-50 w-[min(92vw,380px)] overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-black/10"
            >
              <p className="border-b border-black/5 px-5 py-3 font-display font-bold">{t('notify.title')}</p>
              {inbox.data?.items.length ? (
                <ul className="max-h-[60vh] overflow-y-auto">
                  {inbox.data.items.map((n) => (
                    <li key={n.id}>
                      <button
                        onClick={() => { setOpen(false); if (n.link) navigate(n.link) }}
                        className={clsx('flex w-full items-start gap-3 px-5 py-3 text-left text-sm transition hover:bg-black/5', !n.read && 'bg-brick-yellow/10')}
                      >
                        {n.actor ? <Avatar collector={n.actor} size={32} /> : <span className="size-8 shrink-0 rounded-xl bg-brick-yellow" />}
                        <span className="min-w-0 flex-1">
                          <span className="block leading-snug">{notificationText(n)}</span>
                          <span className="mt-0.5 block text-xs text-black/60">{formatDateTime(n.createdAt)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-8 text-center text-sm text-black/60">{t('notify.empty')}</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}
