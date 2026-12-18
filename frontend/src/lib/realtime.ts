import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../store/auth'
import { useUi } from '../store/ui'
import { useLang } from '../i18n'
import type { AppNotification, ChatMessage } from './types'
import { notificationText } from '../components/NotificationBell'

const BASE = import.meta.env.VITE_API_URL ?? '/api/v1'

type Listener = (event: string, data: unknown) => void
const listeners = new Set<Listener>()

/** Lets a page (the chat) react to live events too. */
export function onRealtime(fn: Listener) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

/**
 * Keeps one server-sent event stream open while signed in. It is read with fetch so the usual
 * Authorization header is sent (EventSource cannot send headers), and reconnects with a backoff.
 */
export function useRealtime() {
  const token = useAuth((s) => s.token)
  const qc = useQueryClient()

  useEffect(() => {
    if (!token) return
    const abort = new AbortController()
    let retry = 1000
    let stopped = false

    const handle = (event: string, raw: string) => {
      let data: unknown = raw
      try { data = JSON.parse(raw) } catch { /* plain text */ }
      if (event === 'notification') {
        const n = data as AppNotification
        qc.invalidateQueries({ queryKey: ['notifications'] })
        if (n.type.startsWith('DEAL') || n.type === 'REVIEW') qc.invalidateQueries({ queryKey: ['market-me'] })
        useUi.getState().toast(notificationText(n, useLang.getState().lang))
      } else if (event === 'message') {
        const m = data as ChatMessage
        qc.invalidateQueries({ queryKey: ['chat'] })
        if (!location.pathname.startsWith('/messages')) useUi.getState().toast(`@${m.sender}: ${m.text.slice(0, 80)}`)
      }
      listeners.forEach((fn) => fn(event, data))
    }

    const connect = async () => {
      while (!stopped) {
        try {
          const res = await fetch(`${BASE}/notifications/stream`, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
            signal: abort.signal,
          })
          if (res.status === 401) return
          if (!res.ok || !res.body) throw new Error(String(res.status))
          retry = 1000
          const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
          let buffer = ''
          for (;;) {
            const { value, done } = await reader.read()
            if (done) break
            buffer += value
            let end
            while ((end = buffer.search(/\r?\n\r?\n/)) >= 0) {
              const chunk = buffer.slice(0, end)
              buffer = buffer.slice(end).replace(/^\r?\n\r?\n/, '')
              let event = 'message', data = ''
              for (const line of chunk.split(/\r?\n/)) {
                if (line.startsWith('event:')) event = line.slice(6).trim()
                else if (line.startsWith('data:')) data += (data ? '\n' : '') + line.slice(5).replace(/^ /, '')
              }
              if (data) handle(event, data)
            }
          }
        } catch {
          if (abort.signal.aborted) return
        }
        await new Promise((r) => setTimeout(r, retry))
        retry = Math.min(retry * 2, 30_000)
      }
    }
    connect()
    return () => { stopped = true; abort.abort() }
  }, [token, qc])
}
