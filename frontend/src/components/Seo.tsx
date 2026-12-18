import { createContext, useContext, useEffect } from 'react'
import { useLang, LANGS } from '../i18n'

export type SeoData = {
  title?: string
  description?: string
  image?: string | null
  /** Path of the page without the query, e.g. /sets/at-at-75313. */
  path?: string
  jsonLd?: object | null
  noindex?: boolean
}

/** Filled while prerendering, so the build script can write the head tags into the HTML. */
export const SeoCollector = createContext<SeoData | null>(null)

const SITE = 'BrickHouse'
export const siteUrl = () =>
  (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/+$/, '') ||
  (typeof location !== 'undefined' ? location.origin : 'http://localhost:3000')

export const fullTitle = (title?: string) => (title ? `${title} · ${SITE}` : `${SITE} · LEGO set store`)

function setMeta(attr: 'name' | 'property', key: string, value: string | undefined) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!value) { el?.remove(); return }
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = value
}

function setLink(rel: string, href: string | undefined, hreflang?: string) {
  const sel = hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]:not([hreflang])`
  let el = document.head.querySelector<HTMLLinkElement>(sel)
  if (!href) { el?.remove(); return }
  if (!el) {
    el = document.createElement('link')
    el.rel = rel
    if (hreflang) el.hreflang = hreflang
    document.head.appendChild(el)
  }
  el.href = href
}

/** Title, description, canonical and hreflang links, Open Graph tags and JSON-LD for the current page. */
export function Seo(props: SeoData) {
  const collector = useContext(SeoCollector)
  if (collector) Object.assign(collector, props)
  const lang = useLang((s) => s.lang)
  const { title, description, image, path, jsonLd, noindex } = props
  const ld = jsonLd ? JSON.stringify(jsonLd) : ''

  useEffect(() => {
    const base = siteUrl()
    const url = path ? base + path : undefined
    document.title = fullTitle(title)
    setMeta('name', 'description', description)
    setMeta('name', 'robots', noindex ? 'noindex' : undefined)
    setMeta('property', 'og:title', fullTitle(title))
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:image', image ?? undefined)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:locale', LANGS.find((l) => l.code === lang)?.locale.replace('-', '_'))
    setLink('canonical', url && (lang === 'en' ? url : `${url}${url.includes('?') ? '&' : '?'}lang=${lang}`))
    for (const l of LANGS) setLink('alternate', url && `${url}${url.includes('?') ? '&' : '?'}lang=${l.code}`, l.code)
    setLink('alternate', url, 'x-default')
    let script = document.getElementById('jsonld')
    if (ld) {
      if (!script) {
        script = document.createElement('script')
        script.id = 'jsonld'
        script.setAttribute('type', 'application/ld+json')
        document.head.appendChild(script)
      }
      script.textContent = ld
    } else {
      script?.remove()
    }
  }, [title, description, image, path, ld, noindex, lang])

  return null
}
