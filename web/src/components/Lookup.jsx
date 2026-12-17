import { useEffect, useMemo, useRef, useState } from 'react'
import { comparisons, families } from '../data/comparisons.js'
import { Drawing } from './ui.jsx'
import { usd, fullName } from '../lib/format.js'
import { pasteLink, requestMessage, watchRequest } from '../lib/paste.js'
import ResearchedProduct from './ResearchedProduct.jsx'
import { getProduct } from '../lib/lookalikes.js'
import ExplodedView from './ExplodedView.jsx'

const KEYWORDS = {
  cars: 'car suv crossover hybrid',
  airFryers: 'air fryer kitchen appliance',
  kitchenTools: 'kitchen tool mandoline mandolin slicer',
}

const catalog = Object.entries(families).flatMap(([cat, list]) =>
  list.map((p) => ({
    ...p,
    cat,
    twins: list.length - 1,
    haystack: `${p.brand} ${p.name} ${comparisons[cat].label} ${KEYWORDS[cat]}`.toLowerCase(),
  })),
)

export default function Lookup({ onPick, initialQuery = '' }) {
  const [query, setQuery] = useState(initialQuery)
  const [link, setLink] = useState('')
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState(null)
  const [found, setFound] = useState(null)
  const [reading, setReading] = useState(false)
  const stopWatch = useRef(null)
  useEffect(() => () => stopWatch.current?.(), [])
  const [hovered, setHovered] = useState(null)
  const q = query.trim().toLowerCase()
  const results = useMemo(
    () => (q ? catalog.filter((p) => q.split(/\s+/).every((w) => p.haystack.includes(w))) : catalog),
    [q],
  )
  const preview = hovered ?? results[0] ?? catalog[0]
  const pair = comparisons[preview.cat]

  // Opens a look-alike in place of the current product.
  const openProduct = async (slug) => {
    stopWatch.current?.()
    setReading(false)
    const product = await getProduct(slug)
    if (!product) {
      setNotice('That product could not be loaded. Try again in a moment.')
      return
    }
    setNotice(null)
    setFound(product)
  }

  const submitPaste = async (e) => {
    e.preventDefault()
    const raw = link.trim()
    if (!raw || pending) return
    stopWatch.current?.()
    setPending(true)
    setNotice(null)
    setFound(null)
    setReading(false)
    const result = await pasteLink(raw)
    setPending(false)
    if (!result.ok) {
      setNotice(result.error)
      return
    }
    if (result.body.status === 'cached') {
      const product = result.body.product
      const known = catalog.find((p) => p.brand === product.brand && p.name === product.name)
      if (known) {
        onPick(known)
        return
      }
      setFound(product)
      return
    }
    const { request, research } = result.body
    setNotice(requestMessage(request, { research }))
    if (!research || !request?.id || request.status !== 'queued') return
    // The Worker reads the page in the background; check back until it is done.
    setReading(true)
    stopWatch.current = watchRequest(request.id, (update) => {
      if (update.product) {
        setReading(false)
        setNotice(null)
        setFound(update.product)
        return
      }
      const settled = update.timedOut || ['failed', 'unsupported'].includes(update.request?.status)
      if (settled) setReading(false)
      setNotice(requestMessage(update.request ?? request, { research, timedOut: update.timedOut }))
    })
  }

  return (
    <section aria-labelledby="lookup" className="pt-4 sm:pt-8">
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div>
      <h1 id="lookup" className="max-w-[18ch] font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
        What are you thinking of buying?
      </h1>
      <p className="mt-3 max-w-[60ch] text-lg text-muted">
        Search a product and we'll find its mechanical twins: the models built on the same platform, in the same factory.
      </p>

      <form className="mt-8" onSubmit={submitPaste}>
        <label htmlFor="paste" className="text-sm font-semibold">Paste a product link</label>
        <div className="mt-2 flex items-center gap-3 rounded-xl border-2 border-ink bg-card px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
          <input
            id="paste"
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck="false"
            value={link}
            onChange={(e) => {
              setLink(e.target.value)
              if (notice && !reading) setNotice(null)
            }}
            placeholder="https://www.pamperedchef.com/…"
            className="min-h-14 w-full bg-transparent text-lg outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={pending || !link.trim()}
            className="min-h-10 flex-none whitespace-nowrap rounded-lg bg-ink px-4 text-sm font-semibold text-paper disabled:opacity-50"
          >
            {pending ? 'Looking…' : 'Look it up'}
          </button>
        </div>
        {notice && (
          <p role="status" className="mt-3 flex items-center gap-2 text-sm text-ink">
            {reading && <span aria-hidden="true" className="inline-block size-2 animate-pulse rounded-full bg-ink" />}
            {notice}
          </p>
        )}
        {found && <ResearchedProduct product={found} onOpen={openProduct} />}
      </form>

      <form
        role="search"
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault()
          if (results[0]) onPick(results[0])
        }}
      >
        <label htmlFor="q" className="mb-2 block text-sm font-semibold">Or search by name</label>
        <div className="flex items-center gap-3 rounded-xl border-2 border-ink bg-card px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
          <svg viewBox="0 0 20 20" className="size-5 flex-none text-muted" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M13 13l5 5" stroke="currentColor" strokeWidth="2" />
          </svg>
          <input
            id="q"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try “RAV4” or “air fryer”"
            className="min-h-14 w-full bg-transparent text-lg outline-none placeholder:text-muted"
          />
          <button type="submit" className="min-h-10 flex-none whitespace-nowrap rounded-lg bg-ink px-4 text-sm font-semibold text-paper">
            Find twins
          </button>
        </div>
      </form>
      </div>
      <div>
        <p className="mb-2 text-sm text-muted">
          Under the badge: <span className="font-semibold text-ink">{pair.products[0].brand} {pair.products[0].name}</span> vs{' '}
          <span className="font-semibold text-ink">{pair.products[1].brand} {pair.products[1].name}</span>
        </p>
        <ExplodedView key={preview.cat} kind={preview.cat} components={pair.components} />
      </div>
      </div>

      <h2 className="mt-10 mb-3 text-sm font-semibold text-muted">
        {q ? `${results.length} match${results.length === 1 ? '' : 'es'}` : 'Popular look-ups'}
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {results.map((p) => (
          <li key={fullName(p)}>
            <button
              onClick={() => onPick(p)}
              onMouseEnter={() => setHovered(p)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(p)}
              onBlur={() => setHovered(null)}
              className="group flex w-full flex-col rounded-xl border border-line bg-card p-4 text-left transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-ink"
            >
              <div className="flex h-24 items-center justify-center rounded-lg bg-paper text-ink/80">
                <Drawing kind={p.cat} />
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-3">
                <span className="text-sm text-muted">{p.brand}</span>
                <span className="font-mono text-sm">{usd(p.price)}</span>
              </div>
              <span className="font-display text-xl font-semibold">{p.name}</span>
              {comparisons[p.cat].unverified ? (
                <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-line/60 px-2.5 py-1 font-mono text-xs text-muted">
                  <span className="size-1.5 rounded-full bg-muted" />
                  {p.twins} look-alike{p.twins === 1 ? '' : 's'}, unverified
                </span>
              ) : (
                <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-same-bg px-2.5 py-1 font-mono text-xs text-same">
                  <span className="size-1.5 rounded-full bg-same" />
                  {p.twins} mechanical twins found
                </span>
              )}
            </button>
          </li>
        ))}
        {results.length === 0 && (
          <li className="text-muted">No twins on file for that yet. This mockup covers compact hybrid SUVs, 5.8 qt air fryers and upright mandolines.</li>
        )}
      </ul>
    </section>
  )
}
