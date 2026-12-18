// Writes static HTML for the public pages after `vite build`, so they show content before any
// JavaScript runs (fast first paint, readable without JS, good for search engines).
//
//   PRERENDER_API_URL=http://localhost:8088 npm run build
//
// With PRERENDER_API_URL the pages get real data and every set and MOC page from the sitemap is
// prerendered too. Without it only the page shells are written.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

process.env.NODE_ENV = 'production'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const api = process.env.PRERENDER_API_URL?.replace(/\/+$/, '')
const site = (process.env.VITE_SITE_URL ?? '').replace(/\/+$/, '')
const limit = Number(process.env.PRERENDER_LIMIT ?? 500)

// the app calls /api/v1/...: point those calls at the running API, or fail them fast
const realFetch = globalThis.fetch
globalThis.fetch = (input, init) => {
  const url = typeof input === 'string' ? input : input.url
  if (url.startsWith('/')) {
    if (!api) return Promise.reject(new Error('no API while prerendering'))
    return realFetch(api + url, { ...init, headers: { ...(init?.headers ?? {}), 'Accept-Language': 'en' } })
  }
  return realFetch(input, init)
}
// no storage in Node: the stores start empty, like a first visit
globalThis.localStorage = undefined

const { render } = await import(pathToFileURL(join(root, 'dist-ssr', 'entry-server.js')).href)
const template = await readFile(join(dist, 'index.html'), 'utf8')
// the empty shell answers every route that has no file of its own (see nginx.conf)
await writeFile(join(dist, 'app.html'), template)

const routes = ['/', '/catalog', '/themes', '/community', '/mocs', '/market', '/gift']
if (api) {
  try {
    const xml = await (await realFetch(`${api}/api/v1/seo/sitemap.xml`)).text()
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
      .map((m) => new URL(m[1]).pathname)
      .filter((p) => p.startsWith('/sets/') || p.startsWith('/mocs/'))
    routes.push(...[...new Set(paths)].slice(0, limit))
  } catch (e) {
    console.warn(`prerender: sitemap unavailable (${e.message}), writing page shells only`)
  }
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const SITE_NAME = 'BrickHouse'
const fullTitle = (t) => (t ? `${t} · ${SITE_NAME}` : `${SITE_NAME} · LEGO set store`)
const LANGS = ['en', 'sk', 'cs', 'ru']

function head(seo, path) {
  const tags = [`<title>${esc(fullTitle(seo.title))}</title>`]
  if (seo.description) tags.push(`<meta name="description" content="${esc(seo.description)}" />`)
  if (seo.noindex) tags.push('<meta name="robots" content="noindex" />')
  tags.push(`<meta property="og:title" content="${esc(fullTitle(seo.title))}" />`, '<meta property="og:type" content="website" />')
  if (seo.description) tags.push(`<meta property="og:description" content="${esc(seo.description)}" />`)
  if (seo.image) tags.push(`<meta property="og:image" content="${esc(seo.image)}" />`)
  if (site && seo.path) {
    const url = site + seo.path
    tags.push(`<link rel="canonical" href="${esc(url)}" />`, `<meta property="og:url" content="${esc(url)}" />`)
    for (const l of LANGS) tags.push(`<link rel="alternate" hreflang="${l}" href="${esc(`${url}?lang=${l}`)}" />`)
    tags.push(`<link rel="alternate" hreflang="x-default" href="${esc(url)}" />`)
  }
  if (seo.jsonLd) tags.push(`<script type="application/ld+json" id="jsonld">${JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c')}</script>`)
  return tags.join('\n    ')
}

let written = 0
for (const path of routes) {
  try {
    const { html, seo, state } = await render(path, { fetchData: !!api })
    const data = state.queries.length ? `<script>window.__RQ_STATE__=${JSON.stringify(state).replace(/</g, '\\u003c')}</script>\n    ` : ''
    const page = template
      .replace(/<title>[^<]*<\/title>\s*/, '')
      .replace(/<meta name="description"[^>]*>\s*/, '')
      .replace('</head>', () => `    ${head(seo, path)}\n  </head>`)
      .replace('<div id="root"></div>', () => `<div id="root">${html}</div>`)
      .replace('<script type="module"', () => `${data}<script type="module"`)
    const file = path === '/' ? join(dist, 'index.html') : join(dist, path, 'index.html')
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, page)
    written++
  } catch (e) {
    console.warn(`prerender: ${path} skipped (${e.message})`)
  }
}
await rm(join(root, 'dist-ssr'), { recursive: true, force: true })
console.log(`prerender: ${written} of ${routes.length} pages written${api ? ` with data from ${api}` : ' (shells only)'}`)
