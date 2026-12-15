import { STATUS } from '../data/comparisons.js'
import { useMemo, useState } from 'react'
import ExplodedView from './ExplodedView.jsx'
import { Pill, Drawing } from './ui.jsx'
import { usd, ORDER } from '../lib/format.js'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'identical', label: 'Identical only' },
  { id: 'different', label: 'Differences only' },
]

function ComparisonHeader({ a, b, delta, kind }) {
  return (
    <section aria-label="Products compared" className="pt-2">
      <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <ProductCard p={a} side="A" kind={kind} />
        <div className="flex items-center justify-center md:px-2">
          <div className="rounded-2xl bg-ink px-6 py-4 text-center text-paper shadow-sm">
            <div className="text-xs font-medium opacity-70">Price delta</div>
            <div className="font-mono text-3xl font-semibold tracking-tight sm:text-4xl">{usd(delta)}</div>
          </div>
        </div>
        <ProductCard p={b} side="B" kind={kind} />
      </div>
    </section>
  )
}

function ProductCard({ p, side, kind }) {
  return (
    <article className="flex flex-col rounded-xl border border-line bg-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="font-mono text-xs text-muted">Product {side}{p.year ? ` · ${p.year}` : ''}</div>
          <div className="mt-1 text-sm font-medium text-muted">{p.brand}</div>
          <h2 className="font-display text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">{p.name}</h2>
        </div>
        <div className="font-mono text-2xl font-semibold sm:text-3xl">{usd(p.price)}</div>
      </div>
      <div className="my-5 flex h-28 items-center justify-center rounded-lg border border-dashed border-line bg-paper text-ink/80">
        <Drawing kind={kind} />
      </div>
      <p className="text-sm text-muted">
        {p.tagline}
        {p.source && (
          <>
            {' · '}
            <a href={p.source} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
              Maker's page
            </a>
          </>
        )}
      </p>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 border-t border-line">
        {p.specs.map(([k, v]) => (
          <div key={k} className="border-b border-line py-2">
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="font-mono text-sm">{v}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}

function DnaMatch({ shared, totals, components, takeaway, onSegment }) {
  const unverified = totals.unverified ?? 0
  return (
    <section aria-labelledby="dna" className="mt-6 rounded-xl border border-line bg-card p-5 sm:p-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-end">
        <div>
          <h2 id="dna" className="text-sm font-semibold text-muted">DNA Match</h2>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="font-mono text-6xl font-semibold tracking-tighter sm:text-7xl">{shared}%</span>
          </div>
          <div className="font-display text-xl font-semibold">{unverified ? 'Verified shared' : 'Mechanically shared'}</div>
          <div className="font-mono text-sm text-muted">
            {unverified ? `${unverified}% looks alike, not yet verified` : `${100 - shared}% different`}
          </div>
        </div>
        <p className="max-w-[60ch] font-display text-xl leading-snug sm:text-2xl">{takeaway}</p>
      </div>

      <div className="mt-8">
        <div className="mb-2 flex justify-between font-mono text-xs text-muted">
          <span>Shared ← {shared}%</span>
          {unverified > 0 && <span>{unverified}% unverified</span>}
          <span>{100 - shared - unverified}% → Different</span>
        </div>
        <div className="flex h-14 gap-[2px] overflow-hidden rounded-md">
          {[...components].sort((x, y) => ORDER[x.status] - ORDER[y.status]).map((c) => (
            <button
              key={c.name}
              onClick={() => onSegment(c.name)}
              title={`${c.name} · ${STATUS[c.status].label} · ${c.weight}%`}
              aria-label={`${c.name}, ${STATUS[c.status].label}, ${c.weight} percent. Show details.`}
              style={{ width: `${c.weight}%` }}
              className={`${STATUS[c.status].bar} group relative transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-paper`}
            >
              <span className="absolute inset-x-1 bottom-1 hidden truncate text-left font-mono text-[11px] text-[var(--on-bar)] sm:block">
                {c.weight >= 10 ? c.name.split(' /')[0] : ''}
              </span>
            </button>
          ))}
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {Object.entries(STATUS).filter(([k]) => totals[k]).map(([k, s]) => (
            <li key={k} className="flex items-center gap-2">
              <span className={`size-3 rounded-sm ${s.dot}`} />
              {s.label}
              <span className="font-mono text-muted">{totals[k]}%</span>
            </li>
          ))}
          <li className="text-muted">Click a segment to jump to that part.</li>
        </ul>
      </div>
    </section>
  )
}

const rowId = (name) => 'row-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

function Breakdown({ components, filter, setFilter, open, toggleRow, setOpen, names }) {
  const rows = components.filter((c) =>
    filter === 'all' ? true : filter === 'identical' ? c.status === 'identical' : c.status !== 'identical',
  )
  const allOpen = rows.length > 0 && rows.every((r) => open.has(r.name))

  return (
    <section aria-labelledby="breakdown">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-3">
        <div>
          <h2 id="breakdown" className="font-display text-3xl font-semibold tracking-tight">Component breakdown</h2>
          <p className="text-sm text-muted">
            What {names[0]} and {names[1]} share, part by part.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Filter components" className="flex rounded-lg border border-line bg-card p-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                role="radio"
                aria-checked={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`min-h-9 rounded-md px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ink ${
                  filter === f.id ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => setOpen(allOpen ? new Set() : new Set(rows.map((r) => r.name)))}
            className="min-h-11 rounded-lg px-3 text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ink"
          >
            {allOpen ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      </div>

      <ul className="divide-y divide-line border-b border-line">
        {rows.map((c) => {
          const isOpen = open.has(c.name)
          return (
            <li key={c.name} id={rowId(c.name)} className="scroll-mt-24">
              <button
                onClick={() => toggleRow(c.name)}
                aria-expanded={isOpen}
                className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-4 text-left hover:bg-card focus-visible:outline-2 focus-visible:outline-ink sm:grid-cols-[minmax(0,1.3fr)_12.5rem_minmax(0,1.6fr)_4rem_1.5rem] xl:grid-cols-[minmax(0,1fr)_12.5rem_3rem_1.5rem]"
              >
                <span className="font-display text-lg font-semibold">{c.name}</span>
                <span className="justify-self-end sm:justify-self-start">
                  <Pill status={c.status} />
                </span>
                <span className="col-span-2 truncate font-mono text-xs text-muted sm:col-span-1 xl:hidden">{c.part}</span>
                <span className="hidden text-right font-mono text-sm text-muted sm:block">{c.weight}%</span>
                <Chevron open={isOpen} />
              </button>
              {isOpen && <p className="-mt-2 hidden pb-3 font-mono text-xs text-muted xl:block">{c.part}</p>}
              {isOpen && (
                <div className="grid gap-3 pb-5 sm:grid-cols-2">
                  <Detail title="What's the same" tone={c.status === 'unverified' ? 'unverified' : 'same'} text={c.same} />
                  <Detail title="What's different" tone={c.status === 'identical' ? 'muted' : c.status} text={c.different} />
                  <Sources list={c.sources} />
                </div>
              )}
            </li>
          )
        })}
        {rows.length === 0 && <li className="py-8 text-center text-muted">No components match this filter.</li>}
      </ul>
    </section>
  )
}

// Nick's rule: every claim shows where it came from, or says plainly that it has no source yet.
function Sources({ list }) {
  return (
    <p className="text-sm text-muted sm:col-span-2">
      <span className="font-semibold">Sources: </span>
      {list?.length
        ? list.map(([label, url], i) => (
            <span key={url}>
              {i > 0 && ' · '}
              <a href={url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
                {label}
              </a>
            </span>
          ))
        : 'none yet (sample data, editor estimate)'}
    </p>
  )
}

function Detail({ title, tone, text }) {
  const border = { same: 'border-same', tuned: 'border-tuned', unique: 'border-unique', unverified: 'border-muted', muted: 'border-line' }[tone]
  return (
    <div className={`rounded-lg border-l-4 ${border} bg-card p-4`}>
      <div className="text-xs font-semibold text-muted">{title}</div>
      <p className="mt-1 text-[15px] leading-relaxed">{text}</p>
    </div>
  )
}

function Chevron({ open }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={`hidden size-5 text-muted transition-transform sm:block ${open ? 'rotate-180' : ''}`}
    >
      <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function Tradeoffs({ data, delta, pricier, cheaper }) {
  // Unpriced comparisons (no sourced cost split) list the differences without dollar bars.
  const priced = data.spendMore.every((s) => s.amount != null)
  const max = priced ? Math.max(...data.spendMore.map((s) => s.amount)) : 1
  const badge = data.spendMore[0]
  return (
    <section aria-labelledby="money" className="mt-12">
      <h2 id="money" className="border-b border-ink pb-3 font-display text-3xl font-semibold tracking-tight">
        Where your money goes
      </h2>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-line bg-card p-5 sm:p-6">
          <h3 className="font-display text-xl font-semibold">Why spend more</h3>
          <p className="text-sm text-muted">
            What the extra <span className="font-mono text-ink">{usd(delta)}</span> for the {pricier.brand} actually buys you
          </p>
          <ul className="mt-5 space-y-4">
            {data.spendMore.map((s, i) => (
              <li key={s.item}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{s.item}</span>
                  {priced && <span className="font-mono text-sm">{usd(s.amount)}</span>}
                </div>
                {priced && (
                  <div className="mt-1.5 h-2 rounded-full bg-paper">
                    <div
                      className={`h-2 rounded-full ${i === 0 ? 'bg-ink' : 'bg-unique'}`}
                      style={{ width: `${(s.amount / max) * 100}%` }}
                    />
                  </div>
                )}
                <p className="mt-1 text-sm text-muted">{s.note}</p>
              </li>
            ))}
          </ul>
          {priced ? (
            <div className="mt-6 flex items-baseline justify-between rounded-lg bg-paper px-4 py-3">
              <span className="text-sm font-semibold">Badge tax</span>
              <span className="font-mono text-sm">
                {usd(badge.amount)} · {Math.round((badge.amount / delta) * 100)}% of the gap
              </span>
            </div>
          ) : (
            <p className="mt-6 rounded-lg bg-paper px-4 py-3 text-sm text-muted">
              No dollar split yet: we haven't found sourced cost data for these differences.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-line bg-card p-5 sm:p-6">
          <h3 className="font-display text-xl font-semibold">Why save money</h3>
          <p className="text-sm text-muted">What you keep with the {cheaper.brand} for less</p>
          <ul className="mt-5 space-y-3">
            {data.saveMoney.map((s) => (
              <li key={s} className="flex gap-3">
                <svg viewBox="0 0 20 20" className="mt-0.5 size-5 flex-none text-same" aria-hidden="true">
                  <circle cx="10" cy="10" r="9" fill="currentColor" opacity=".15" />
                  <path d="M6 10.5l2.5 2.5L14 7.5" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
                <span>{s}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-lg border border-same/40 bg-same-bg px-4 py-3 text-sm">
            <span className="font-semibold text-same">Buy the {cheaper.brand} if</span>{' '}
            you care about what the {data.noun} does. <span className="font-semibold">Buy the {pricier.brand} if</span>{' '}
            {data.pricierIf.replace('{delta}', usd(delta))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default function CompareView({ data }) {
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(() => new Set())

  const [a, b] = data.products
  const delta = Math.abs(b.price - a.price)
  const pricier = b.price >= a.price ? b : a

  const totals = useMemo(() => {
    const t = { identical: 0, tuned: 0, unverified: 0, unique: 0 }
    for (const c of data.components) t[c.status] += c.weight
    return t
  }, [data])
  const shared = totals.identical + totals.tuned

  const toggleRow = (name) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })

  const revealRow = (name) => {
    setFilter('all')
    setOpen((prev) => new Set(prev).add(name))
    requestAnimationFrame(() =>
      document.getElementById(rowId(name))?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
    )
  }

  return (
    <>
      <ComparisonHeader a={a} b={b} delta={delta} kind={data.id} />
      <DnaMatch shared={shared} totals={totals} components={data.components} takeaway={data.takeaway} onSegment={revealRow} />
      <div className="mt-12 grid items-start gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="xl:sticky xl:top-24">
          <ExplodedView kind={data.id} components={data.components} onSelect={revealRow} />
          <p className="mt-2 text-sm text-muted">Click a part to open it in the breakdown.</p>
        </div>
        <Breakdown
          components={data.components}
          filter={filter}
          setFilter={setFilter}
          open={open}
          toggleRow={toggleRow}
          setOpen={setOpen}
          names={[a.brand, b.brand]}
        />
      </div>
      <Tradeoffs data={data} delta={delta} pricier={pricier} cheaper={pricier === a ? b : a} />
    </>
  )
}
