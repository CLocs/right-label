import { scoreOf } from '../data/comparisons.js'
import { Drawing } from './ui.jsx'
import { usd, fullName } from '../lib/format.js'
import Priorities from './Priorities.jsx'

// Step 4: every twin ranked by the buyer's priorities, re-sortable.
export default function Recommend({ cat, family, metricList, priorities, setPriorities, weights, picked, sortBy, setSortBy }) {
  const byId = Object.fromEntries(metricList.map((m) => [m.id, m]))
  const base = family.find((c) => c.base)
  const rows = family.map((c) => ({ c, score: scoreOf(c, weights) }))
  const recommended = [...rows].sort((x, y) => y.score - x.score)[0].c

  const sorters = {
    recommended: (x, y) => y.score - x.score,
    priceLow: (x, y) => x.c.price - y.c.price,
    priceHigh: (x, y) => y.c.price - x.c.price,
    dna: (x, y) => (y.c.dna ?? -1) - (x.c.dna ?? -1),
    ...Object.fromEntries(metricList.map((m) => [m.id, (x, y) => y.c.scores[m.id][0] - x.c.scores[m.id][0]])),
  }
  const sorted = [...rows].sort(sorters[sortBy] ?? sorters.recommended)
  const maxPrice = Math.max(...family.map((c) => c.price))
  const topMetrics = priorities.filter((p) => p.on).slice(0, 3)

  const reason = (c) => {
    const strengths = topMetrics
      .filter((p) => c.scores[p.id][0] === Math.max(...family.map((o) => o.scores[p.id][0])))
      .map((p) => byId[p.id].label.toLowerCase())
    if (!strengths.length) return `Doesn't lead on any of your top ${topMetrics.length} priorities.`
    return `Leads on ${strengths.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`
  }

  return (
    <section aria-labelledby="recommend" className="pt-2">
      <h1 id="recommend" className="font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
        Best for you: {fullName(recommended)}
      </h1>
      <p className="mt-3 max-w-[62ch] text-lg text-muted">
        Ranked by what you said matters, with {topMetrics.map((p) => byId[p.id].label.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1')} counting most.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-muted">{family.length} {cat === 'kitchenTools' ? 'look-alikes, twin status unverified' : 'mechanical twins'}</span>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted">Sort by</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="min-h-10 rounded-lg border border-line bg-card px-3 text-base focus-visible:outline-2 focus-visible:outline-ink"
              >
                <option value="recommended">Recommended</option>
                <option value="priceLow">Price, low to high</option>
                <option value="priceHigh">Price, high to low</option>
                <option value="dna">DNA match</option>
                {metricList.filter((m) => m.id !== 'price').map((m) => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </select>
            </label>
          </div>

          <ol className="space-y-3">
            {sorted.map(({ c, score }, i) => {
              const top = c === recommended
              const premium = c.price - base.price
              return (
                <li
                  key={fullName(c)}
                  className={`grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-xl border bg-card p-4 sm:grid-cols-[2.5rem_7rem_minmax(0,1fr)_8rem] sm:items-center sm:p-5 ${
                    top ? 'border-2 border-ink' : 'border-line'
                  }`}
                >
                  <span className="font-mono text-3xl font-semibold text-muted">{i + 1}</span>
                  <div className="hidden h-16 items-center justify-center rounded-lg bg-paper text-ink/70 sm:flex [&_svg]:h-14">
                    <Drawing kind={cat} />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {top && <span className="rounded-full bg-same px-2.5 py-0.5 text-xs font-semibold text-[var(--on-bar)]">Recommended</span>}
                      {c === picked && <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold text-paper">Your look-up</span>}
                    </div>
                    <div className="mt-1 text-sm text-muted">{c.brand}</div>
                    <div className="font-display text-xl font-semibold leading-tight">{c.name}</div>
                    <p className="mt-1 text-sm">{reason(c)}</p>
                    <div className="mt-3 flex items-center gap-3 font-mono text-xs text-muted">
                      <span className="w-16 flex-none">{usd(c.price)}</span>
                      <span className="h-1.5 flex-1 rounded-full bg-paper">
                        <span className="block h-1.5 rounded-full bg-ink/70" style={{ width: `${(c.price / maxPrice) * 100}%` }} />
                      </span>
                      <span className="flex-none whitespace-nowrap text-right">
                        {c.base ? 'Base model' : premium > 0 ? `+${usd(premium)} vs base` : `${usd(-premium)} less`}
                      </span>
                    </div>
                  </div>
                  <div className="col-span-2 flex items-baseline justify-between border-t border-line pt-3 sm:col-span-1 sm:block sm:border-0 sm:pt-0 sm:text-right">
                    <div className={`font-mono text-3xl font-semibold ${top ? 'text-same' : ''}`}>{score.toFixed(1)}</div>
                    <div className="font-mono text-xs text-muted">score · {c.dna == null ? 'DNA unverified' : `${c.dna}% DNA`}</div>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
        <Priorities metricList={metricList} priorities={priorities} setPriorities={setPriorities} />
      </div>
    </section>
  )
}
