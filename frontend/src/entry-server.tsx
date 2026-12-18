import { StrictMode } from 'react'
import { prerender } from 'react-dom/static'
import { StaticRouter } from 'react-router-dom'
import { dehydrate, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import { SeoCollector, type SeoData } from './components/Seo'

/**
 * Renders one route to HTML at build time (see scripts/prerender.mjs).
 *
 * The first pass only records which queries the page asks for. When the build can reach the API,
 * those queries are fetched and the page is rendered again with the data, so the HTML holds
 * real content and the browser starts from the same data.
 */
export async function render(url: string, opts: { fetchData: boolean }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } })

  const once = async () => {
    const seo: SeoData = {}
    const tree = (
      <StrictMode>
        <SeoCollector.Provider value={seo}>
          <QueryClientProvider client={client}>
            <StaticRouter location={url}>
              <App />
            </StaticRouter>
          </QueryClientProvider>
        </SeoCollector.Provider>
      </StrictMode>
    )
    // one piece of HTML: no boundaries moved into place by script, so nothing waits for a reveal
    const { prelude } = await prerender(tree, { progressiveChunkSize: Number.MAX_SAFE_INTEGER })
    return { html: await new Response(prelude).text(), seo }
  }

  let page = await once()
  if (opts.fetchData) {
    const pending = client.getQueryCache().getAll().filter((q) => q.state.status === 'pending' && q.options.queryFn)
    await Promise.all(
      pending.map((q) =>
        client.fetchQuery({ queryKey: q.queryKey, queryFn: q.options.queryFn as () => Promise<unknown> }).catch(() => client.removeQueries({ queryKey: q.queryKey, exact: true })),
      ),
    )
    if (pending.length) page = await once()
  }
  // only finished queries go to the browser; it fetches the rest itself
  const state = dehydrate(client, { shouldDehydrateQuery: (q) => q.state.status === 'success' })
  return { ...page, state }
}
