import { scoreOf } from '../data/comparisons.js'
import { Drawing } from './ui.jsx'
import { usd, fullName } from '../lib/format.js'
import Priorities from './Priorities.jsx'

// Step 3: the teardown reduced to a few plain metrics, one column per twin.
export default function Simplify({ cat, family, metricList, priorities, setPriorities, weights, picked }) {
  const byId = Object.fromEntries(metricList.map((m) => [m.id, m]))
  const ordered = [...priorities.filter((p) => p.on), ...priorities.filter((p) => !p.on)]
  const best = (id) => Math.max(...family.map((c) => c.scores[id][0]))
  const overall = family.map((c) => scoreOf(c, weights))
  const topOverall = Math.max(...overall)
  const onCount = priorities.filter((p) => p.on).length

  return (
    <section aria-labelledby="simplify" className="pt-2">
      <h1 id="simplify" className="font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
        {onCount} numbers instead of {family.length * 8} parts
      </h1>
      <p className="mt-3 max-w-[62ch] text-lg text-muted">
        The teardown, boiled down to what you'd feel as an owner. Reorder or switch off metrics and the scores update.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="overflow-x-auto rounded-xl border border-line bg-card">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line align-bottom">
                <th className="w-[28%] p-4 text-sm font-semibold text-muted">Metric</th>
                {family.map((c) => (
                  <th key={fullName(c)} className={`px-4 py-3 ${c === picked ? 'bg-paper' : ''}`}>
                    <div className="mb-1 flex h-12 items-center text-ink/70 [&_svg]:h-12">
                      <Drawing kind={cat} />
                    </div>
                    <div className="text-xs font-medium text-muted">
                      {c.brand}
                      {c === picked && <span className="ml-2 rounded bg-ink px-1.5 py-0.5 text-paper">Your look-up</span>}
                    </div>
                    <div className="font-display text-lg font-semibold leading-tight">{c.name}</div>
                    <div className="font-mono text-sm text-muted">{usd(c.price)}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-line">
                <td className="px-4 py-3 text-sm font-semibold">DNA match</td>
                {family.map((c) => (
                  <td key={fullName(c)} className={`px-4 py-3 font-mono text-sm ${c === picked ? 'bg-paper' : ''}`}>
                    {c.base ? 'Base model' : c.dna == null ? 'Unverified' : `${c.dna}% shared`}
                  </td>
                ))}
              </tr>
              {ordered.map((p) => {
                const top = best(p.id)
                return (
                  <tr key={p.id} className={`border-b border-line ${p.on ? '' : 'opacity-40'}`}>
                    <td className="px-4 py-3">
                      <div className="font-medium">{byId[p.id].label}</div>
                      <div className="font-mono text-xs text-muted">{p.on ? `weight ×${weights[p.id]}` : 'not counted'}</div>
                    </td>
                    {family.map((c) => {
                      const [score, value] = c.scores[p.id]
                      const win = p.on && score === top
                      return (
                        <td key={fullName(c)} className={`px-4 py-3 ${c === picked ? 'bg-paper' : ''}`}>
                          <div className={`text-sm ${win ? 'font-semibold' : ''}`}>{value}</div>
                          <div className="mt-1.5 h-1.5 rounded-full bg-line/60">
                            <div className={`h-1.5 rounded-full ${win ? 'bg-same' : 'bg-muted/60'}`} style={{ width: `${score * 10}%` }} />
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
              <tr>
                <td className="px-4 py-3 font-semibold">Your score</td>
                {family.map((c, i) => (
                  <td key={fullName(c)} className={`px-4 py-3 ${c === picked ? 'bg-paper' : ''}`}>
                    <span className={`font-mono text-2xl font-semibold ${overall[i] === topOverall ? 'text-same' : ''}`}>
                      {overall[i].toFixed(1)}
                    </span>
                    <span className="font-mono text-sm text-muted"> / 10</span>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <Priorities metricList={metricList} priorities={priorities} setPriorities={setPriorities} />
      </div>
    </section>
  )
}
