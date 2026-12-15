// The buyer's ranked list of metrics. Order sets weight; the switch drops a metric entirely.
export default function Priorities({ metricList, priorities, setPriorities }) {
  const byId = Object.fromEntries(metricList.map((m) => [m.id, m]))
  const onCount = priorities.filter((p) => p.on).length

  const move = (i, dir) =>
    setPriorities((prev) => {
      const next = [...prev]
      const j = i + dir
      if (j < 0 || j >= next.length) return prev
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })

  const toggle = (id) =>
    setPriorities((prev) => prev.map((p) => (p.id === id ? { ...p, on: !p.on } : p)))

  return (
    <aside aria-labelledby="prio" className="rounded-xl border border-line bg-card p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="prio" className="font-display text-lg font-semibold">What matters to you</h2>
        <button
          onClick={() => setPriorities(metricList.map((m) => ({ id: m.id, on: true })))}
          className="min-h-9 text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
        >
          Reset
        </button>
      </div>
      <p className="text-sm text-muted">Higher in the list counts more. Switch off what you don't care about.</p>
      <ol className="mt-4 space-y-2">
        {priorities.map((p, i) => (
          <li
            key={p.id}
            className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${p.on ? 'border-line bg-paper' : 'border-dashed border-line opacity-60'}`}
          >
            <span className="w-6 text-center font-mono text-sm text-muted">{p.on ? priorities.filter((x) => x.on).indexOf(p) + 1 : '–'}</span>
            <span className={`flex-1 font-medium ${p.on ? '' : 'line-through'}`}>{byId[p.id].label}</span>
            <IconBtn label={`Move ${byId[p.id].label} up`} disabled={i === 0} onClick={() => move(i, -1)} d="M5 12l5-5 5 5" />
            <IconBtn label={`Move ${byId[p.id].label} down`} disabled={i === priorities.length - 1} onClick={() => move(i, 1)} d="M5 8l5 5 5-5" />
            <button
              role="switch"
              aria-checked={p.on}
              aria-label={`Count ${byId[p.id].label}`}
              disabled={p.on && onCount === 1}
              onClick={() => toggle(p.id)}
              className={`relative ml-1 h-6 w-10 flex-none rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-40 ${p.on ? 'bg-ink' : 'bg-line'}`}
            >
              <span className={`absolute top-1 size-4 rounded-full bg-paper transition-all ${p.on ? 'left-5' : 'left-1'}`} />
            </button>
          </li>
        ))}
      </ol>
    </aside>
  )
}

function IconBtn({ label, onClick, disabled, d }) {
  return (
    <button
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-8 flex-none place-items-center rounded-md text-muted hover:bg-card hover:text-ink focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-25"
    >
      <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true">
        <path d={d} fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    </button>
  )
}
