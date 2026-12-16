import { useEffect, useMemo, useState } from 'react'
import { comparisons, families, metrics, weightsFor } from './data/comparisons.js'
import { Logo, TAGLINE } from './components/ui.jsx'
import { fullName } from './lib/format.js'
import Lookup from './components/Lookup.jsx'
import CompareView from './components/Compare.jsx'
import { useComparison } from './lib/comparisonFromApi.js'
import Simplify from './components/Simplify.jsx'
import Recommend from './components/Recommend.jsx'

// The user story, one step per view. Each view has a plain #hash so it can be linked.
const STEPS = [
  { id: 'lookup', label: 'Look up' },
  { id: 'compare', label: 'Compare' },
  { id: 'simplify', label: 'Simplify' },
  { id: 'recommend', label: 'Recommend' },
]

const stepFromHash = () => {
  const h = location.hash.slice(1)
  return STEPS.some((s) => s.id === h) ? h : 'lookup'
}

const defaultPriorities = () =>
  Object.fromEntries(Object.entries(metrics).map(([cat, list]) => [cat, list.map((m) => ({ id: m.id, on: true }))]))

export default function App() {
  const [step, setStep] = useState(stepFromHash)
  const [cat, setCat] = useState('cars')
  const [pickedName, setPickedName] = useState(null)
  const [priorities, setAllPriorities] = useState(defaultPriorities)
  const [sortBy, setSortBy] = useState('recommended')

  useEffect(() => {
    const onHash = () => {
      setStep(stepFromHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (id) => {
    if (location.hash.slice(1) === id) return
    location.hash = id
  }

  const family = families[cat]
  const picked = family.find((p) => fullName(p) === pickedName) ?? family.find((p) => p.base)
  const prio = priorities[cat]
  const setPriorities = (fn) => setAllPriorities((all) => ({ ...all, [cat]: typeof fn === 'function' ? fn(all[cat]) : fn }))
  const weights = useMemo(() => weightsFor(prio), [prio])

  const pick = (p) => {
    setCat(p.cat)
    setPickedName(fullName(p))
    setSortBy('recommended')
    go('compare')
  }

  const index = STEPS.findIndex((s) => s.id === step)
  const next = STEPS[index + 1]
  const shared = { cat, family, metricList: metrics[cat], priorities: prio, setPriorities, weights, picked }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-10 border-b border-ink/90 bg-card">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <a href="#lookup" className="flex items-baseline gap-3 rounded focus-visible:outline-2 focus-visible:outline-ink">
            <Logo />
            <span className="hidden text-sm text-muted lg:inline">{TAGLINE}</span>
          </a>
          <nav aria-label="Steps" className="-mx-1 overflow-x-auto">
            <ol className="flex gap-1 px-1">
              {STEPS.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    aria-current={s.id === step ? 'step' : undefined}
                    className={`flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ink ${
                      s.id === step ? 'bg-ink text-paper' : i < index ? 'text-ink hover:bg-paper' : 'text-muted hover:bg-paper hover:text-ink'
                    }`}
                  >
                    <span
                      className={`grid size-5 place-items-center rounded-full font-mono text-[11px] ${
                        s.id === step ? 'bg-paper text-ink' : i < index ? 'bg-ink text-paper' : 'border border-line'
                      }`}
                    >
                      {i + 1}
                    </span>
                    {s.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-4 pb-20 sm:px-6">
        {step !== 'lookup' && (
          <div className="flex flex-wrap items-center justify-between gap-3 py-5 text-sm">
            <span className="text-muted">
              You looked up <span className="font-semibold text-ink">{fullName(picked)}</span> · {family.length - 1}{' '}
              {comparisons[cat].unverified ? 'possible twin (unverified) ·' : 'mechanical twins on'}{' '}
              <span className="font-mono text-ink">{comparisons[cat].platform}</span>
            </span>
            <a href="#lookup" className="font-medium underline underline-offset-4 hover:no-underline">
              Change product
            </a>
          </div>
        )}

        {step === 'lookup' && <Lookup onPick={pick} />}
        {step === 'compare' && <StoredCompare key={cat} cat={cat} />}
        {step === 'simplify' && <Simplify {...shared} />}
        {step === 'recommend' && <Recommend {...shared} sortBy={sortBy} setSortBy={setSortBy} />}

        {next && step !== 'lookup' && (
          <div className="mt-12 flex justify-end">
            <a
              href={`#${next.id}`}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-ink px-6 font-semibold text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Next: {next.id === 'simplify' ? 'Reduce to simple metrics' : 'See what we recommend'}
              <span aria-hidden="true">→</span>
            </a>
          </div>
        )}

        <p className="mt-10 border-t border-line pt-4 font-mono text-xs text-muted">
          Car and air fryer data is illustrative sample data. Mandoline specs come from each maker's product page, linked on every part; scores are our ranking of those specs.
        </p>
      </main>
    </div>
  )
}

// Compare draws stored pairs from the database, with a plain note on where the figures came from.
function StoredCompare({ cat }) {
  const { data, source } = useComparison(cat, comparisons[cat])
  if (source === 'loading') {
    return <p role="status" className="py-16 text-center text-muted">Loading the sourced comparison…</p>
  }
  return (
    <>
      {source === 'database' && (
        <p className="mb-3 text-sm text-muted">
          Specs and parts below come from the Right Label database. Open any dot to see the maker's own sentence.
        </p>
      )}
      {source === 'fallback' && (
        <p role="status" className="mb-3 text-sm text-muted">
          The database did not answer, so this is the saved sample copy of the comparison.
        </p>
      )}
      <CompareView data={data} />
    </>
  )
}
