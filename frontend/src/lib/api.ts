import { useAuth } from '../store/auth'
import { translate, useLang } from '../i18n'

const BASE = import.meta.env.VITE_API_URL ?? '/api/v1'

export class ApiError extends Error {
  status: number
  fields: Record<string, string>
  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

type Query = Record<string, string | number | boolean | string[] | undefined | null>

function toSearch(query?: Query) {
  if (!query) return ''
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v))
    else params.set(key, String(value))
  }
  const s = params.toString()
  return s ? `?${s}` : ''
}

/** URL of an uploaded community photo. */
export const fileUrl = (name: string) => `${BASE}/files/${name}`

export async function api<T>(
  path: string,
  opts: { method?: string; body?: unknown; query?: Query; form?: FormData; signal?: AbortSignal } = {},
): Promise<T> {
  const token = useAuth.getState().token
  const json = opts.body !== undefined
  const res = await fetch(`${BASE}${path}${toSearch(opts.query)}`, {
    method: opts.method ?? 'GET',
    headers: {
      ...(json ? { 'Content-Type': 'application/json' } : {}),
      'Accept-Language': useLang.getState().lang,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: opts.form ?? (json ? JSON.stringify(opts.body) : undefined),
    signal: opts.signal,
  })
  if (res.status === 401 && token) useAuth.getState().logout()
  if (!res.ok) {
    let message = translate('common.somethingWrong')
    let detail: string | undefined
    let fields: Record<string, string> = {}
    try {
      const data = await res.json()
      detail = data.detail
      fields = data.errors ?? {}
    } catch {
      /* empty body */
    }
    if (detail) message = detail
    // a bare 401 means the page needs a session; a 401 with a reason (wrong password on sign-in) keeps the reason
    else if (res.status === 401 && !token) message = translate('common.signInToContinue')
    throw new ApiError(res.status, message, fields)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}
