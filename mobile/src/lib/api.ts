import { API_BASE } from './config'
import { useAuth } from '../store/auth'
import { translate, useLang } from '../i18n'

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
  const parts: string[] = []
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    const values = Array.isArray(value) ? value : [String(value)]
    for (const v of values) parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(v)}`)
  }
  return parts.length ? `?${parts.join('&')}` : ''
}

/** URL of an uploaded community photo. */
export const fileUrl = (name: string) => `${API_BASE}/files/${name}`

export async function api<T>(
  path: string,
  opts: { method?: string; body?: unknown; query?: Query; form?: FormData; signal?: AbortSignal } = {},
): Promise<T> {
  const token = useAuth.getState().token
  const json = opts.body !== undefined
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}${toSearch(opts.query)}`, {
      method: opts.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(json ? { 'Content-Type': 'application/json' } : {}),
        'Accept-Language': useLang.getState().lang,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: opts.form ?? (json ? JSON.stringify(opts.body) : undefined),
      signal: opts.signal,
    })
  } catch {
    throw new ApiError(0, translate('common.offline'))
  }
  if (res.status === 401 && token) useAuth.getState().logout()
  if (!res.ok) {
    let message = translate('common.somethingWrong')
    let fields: Record<string, string> = {}
    try {
      const data = await res.json()
      message = data.detail ?? message
      fields = data.errors ?? {}
    } catch {
      /* empty body */
    }
    if (res.status === 401 && !token) message = translate('common.signInToContinue')
    throw new ApiError(res.status, message, fields)
  }
  if (res.status === 204) return undefined as T
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export const errorText = (e: unknown) => (e instanceof ApiError ? e.message : translate('common.somethingWrong'))
