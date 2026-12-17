import { useEffect, useState } from 'react'
import { searchMessage, stillLooking, watchLookalikes } from '../lib/lookalikes.js'

function label(key) {
  const s = key.replace(/_/g, ' ')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function host(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function value(fact) {
  return `${fact.value}${fact.unit ? ` ${fact.unit}` : ''}`
}

// One side of a compared item: the stated value and the exact sentence, linked to its page.
function Side({ fact, who }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted">{who}</p>
      <blockquote className="mt-0.5 border-l-2 border-line pl-2 text-sm">“{fact.quote}”</blockquote>
      <a href={fact.url} target="_blank" rel="noreferrer" className="text-xs text-muted underline underline-offset-2 hover:text-ink">
        {host(fact.url)}
      </a>
    </div>
  )
}

function Item({ item, mine, theirs, tone }) {
  return (
    <li className="border-t border-line py-3 first:border-t-0">
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
        <span className="flex items-center gap-2 font-medium">
          <span aria-hidden="true" className={`inline-block size-2 rounded-full ${tone === 'same' ? 'bg-same' : 'bg-unique'}`} />
          {item.kind === 'part' ? `Part: ${item.a.key}` : label(item.key)}
        </span>
        {item.kind === 'spec' && (
          <span className="text-muted">
            {value(item.a)} · {value(item.b)}
          </span>
        )}
      </p>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <Side fact={item.a} who={mine} />
        <Side fact={item.b} who={theirs} />
      </div>
    </li>
  )
}

function Match({ match, product, onOpen }) {
  const [open, setOpen] = useState(false)
  const pct = Math.round(match.score * 100)
  const id = `lookalike-${match.slug}`
  const mine = `${product.brand} ${product.name}`
  const theirs = `${match.brand} ${match.name}`
  return (
    <li className="rounded-lg border border-line p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{match.brand}</p>
          <p className="font-semibold">{match.name}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-tuned-bg px-2.5 py-1 font-mono text-xs font-medium text-tuned">
          <span className="size-1.5 rounded-full bg-tuned" />
          Looks alike, unverified
        </span>
      </div>
      <div className="mt-3" role="img" aria-label={`${pct}% of what both pages state is the same`}>
        <div className="flex h-2 overflow-hidden rounded-full bg-line">
          <div className="bg-same" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1 text-sm text-muted">
          {pct}% of what both pages state is the same: {match.shared.length} shared, {match.different.length} different.
        </p>
      </div>
      <div className="mt-2 flex flex-wrap gap-3">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="rounded text-sm underline underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
        >
          {open ? 'Hide the quotes' : 'See what matches, quote by quote'}
        </button>
        {onOpen && (
          <button
            type="button"
            onClick={() => onOpen(match.slug)}
            className="rounded text-sm underline underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
          >
            Open this product
          </button>
        )}
      </div>
      {open && (
        <div id={id} className="mt-3">
          <h4 className="text-sm font-semibold">Stated the same on both pages</h4>
          <ul className="mt-1">
            {match.shared.map((item, i) => (
              <Item key={`s-${i}`} item={item} mine={mine} theirs={theirs} tone="same" />
            ))}
          </ul>
          {match.different.length > 0 && (
            <>
              <h4 className="mt-4 text-sm font-semibold">Stated differently</h4>
              <ul className="mt-1">
                {match.different.map((item, i) => (
                  <Item key={`d-${i}`} item={item} mine={mine} theirs={theirs} tone="different" />
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </li>
  )
}

// Products whose maker pages state the same specs and parts as this one. A lead, not a verdict:
// nothing here shows a shared factory yet.
export default function Lookalikes({ product, onOpen }) {
  // Keyed by product slug where it is used, so a new product starts empty.
  const [body, setBody] = useState(null)
  useEffect(() => watchLookalikes(product.slug, setBody), [product.slug])

  if (!body) return null
  const list = body.lookalikes ?? []
  const message = searchMessage(body)
  const looking = stillLooking(body)

  return (
    <section aria-labelledby={`alike-${product.slug}`} className="mt-6">
      <h3 id={`alike-${product.slug}`} className="text-sm font-semibold">Products that look alike</h3>
      <p className="mt-1 text-sm text-muted">
        Ranked by how many specs and parts both makers’ pages state the same way, word for word. Matching specs don’t prove
        a shared factory, so every match stays unverified until a filing or import record shows one.
      </p>
      {message && (
        <p role="status" className="mt-3 flex items-center gap-2 text-sm">
          {looking && <span aria-hidden="true" className="inline-block size-2 animate-pulse rounded-full bg-ink" />}
          {message}
        </p>
      )}
      {list.length > 0 && (
        <ul className="mt-3 space-y-3">
          {list.map((m) => (
            <Match key={m.slug} match={m} product={product} onOpen={onOpen} />
          ))}
        </ul>
      )}
    </section>
  )
}
