import { useState } from 'react'
import { Dot, SourcePanel } from './Compare.jsx'
import { claimFromApi } from '../lib/confidence.js'
import Lookalikes from './Lookalikes.jsx'

const LEVEL_WORD = { high: 'High confidence', medium: 'Medium confidence', low: 'Low confidence' }

function label(attribute) {
  const s = attribute.replace(/_/g, ' ')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function SpecRow({ claim, id }) {
  const [open, setOpen] = useState(false)
  const ui = claimFromApi(claim)
  const quote = claim.citations[0]?.quote
  return (
    <li className="border-t border-line py-3 first:border-t-0">
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-sm text-muted">{label(claim.attribute)}</span>
        <span className="text-right font-medium">
          {claim.value}
          {claim.unit ? ` ${claim.unit}` : ''}
        </span>
      </div>
      {quote && <blockquote className="mt-1 border-l-2 border-line pl-2 text-sm text-muted">“{quote}”</blockquote>}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="mt-1 inline-flex items-center gap-1.5 rounded text-xs text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
      >
        <Dot level={claim.level} />
        {LEVEL_WORD[claim.level]} · source
      </button>
      {open && <SourcePanel id={id} claim={ui} />}
    </li>
  )
}

// A product read from a pasted page: every value shown carries the sentence it came from.
export default function ResearchedProduct({ product, onOpen }) {
  const own = product.claims.filter((c) => c.subject_kind === 'product')
  const parts = product.components
    .map((part) => ({ part, claims: product.claims.filter((c) => c.subject_id === part.id) }))
    .filter((p) => p.claims.length > 0)
  const source = product.claims[0]?.citations[0]
  const pending = product.pending_review ?? 0

  return (
    <article aria-label={`${product.brand} ${product.name}`} className="mt-4 rounded-xl border border-line bg-card p-5">
      <p className="text-sm text-muted">{product.brand}</p>
      <h2 className="font-display text-2xl font-semibold">{product.name}</h2>
      {source && (
        <p className="mt-1 text-sm text-muted">
          Read from{' '}
          <a href={source.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
            {new URL(source.url).hostname.replace(/^www\./, '')}
          </a>
          . Each value below is quoted from that page.
        </p>
      )}

      {own.length > 0 ? (
        <>
          <h3 className="mt-5 text-sm font-semibold">Specs on the page</h3>
          <ul className="mt-1">
            {own.map((c) => (
              <SpecRow key={c.id} claim={c} id={`spec-${c.id}`} />
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-4 text-sm">No spec on this page could be matched word for word, so none are shown.</p>
      )}

      {parts.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-semibold">Parts the page names</h3>
          <ul className="mt-1">
            {parts.map(({ part, claims }) => (
              <li key={part.id} className="border-t border-line py-3 first:border-t-0">
                <span className="font-medium">{part.name}</span>
                <ul>
                  {claims.map((c) =>
                    c.attribute === 'named_on_page' ? (
                      c.citations[0]?.quote && (
                        <li key={c.id}>
                          <blockquote className="mt-1 border-l-2 border-line pl-2 text-sm text-muted">“{c.citations[0].quote}”</blockquote>
                        </li>
                      )
                    ) : (
                      <SpecRow key={c.id} claim={c} id={`spec-${c.id}`} />
                    ),
                  )}
                </ul>
              </li>
            ))}
          </ul>
        </>
      )}

      {pending > 0 && (
        <p className="mt-5 text-sm text-muted">
          {pending} more value{pending === 1 ? '' : 's'} could not be matched to the page and wait{pending === 1 ? 's' : ''} for an editor.
        </p>
      )}

      <Lookalikes key={product.slug} product={product} onOpen={onOpen} />
    </article>
  )
}
