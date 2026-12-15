import { useMemo, useState } from 'react'
import { comparisons, families } from '../data/comparisons.js'
import { Drawing } from './ui.jsx'
import { usd, fullName } from '../lib/format.js'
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
  const [hovered, setHovered] = useState(null)
  const q = query.trim().toLowerCase()
  const results = useMemo(
    () => (q ? catalog.filter((p) => q.split(/\s+/).every((w) => p.haystack.includes(w))) : catalog),
    [q],
  )
  const preview = hovered ?? results[0] ?? catalog[0]
  const pair = comparisons[preview.cat]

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

      <form
        role="search"
        className="mt-8"
        onSubmit={(e) => {
          e.preventDefault()
          if (results[0]) onPick(results[0])
        }}
      >
        <label htmlFor="q" className="sr-only">Product name</label>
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
