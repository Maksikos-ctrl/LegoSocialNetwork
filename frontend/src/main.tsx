import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { hydrate, QueryClient, QueryClientProvider, type DehydratedState } from '@tanstack/react-query'
import App from './App'
import { loadLang, useLang } from './i18n'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
})

// data the page was prerendered with (scripts/prerender.mjs)
const state = (window as { __RQ_STATE__?: DehydratedState }).__RQ_STATE__
if (state) hydrate(queryClient, state)

const app = (
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>
)

const root = document.getElementById('root')!
const lang = useLang.getState().lang
// prerendered pages are in English: other languages render fresh (once their texts have loaded)
if (root.hasChildNodes() && lang === 'en') hydrateRoot(root, app)
else loadLang(lang).finally(() => createRoot(root).render(app))

// installable PWA: offline shell and cached catalog (production builds only)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  })
}
