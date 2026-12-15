import { useState } from 'react'
import { STATUS } from '../data/comparisons.js'

// Exploded view: each major part drawn as a simple line illustration, stacked
// top to bottom along a dashed axis and colored by whether the two products share it.
// Drawings are representative, not to scale. Each one is centered on x = 0 and
// spans y = 0..h, with its right edge at x = w / 2 for the leader line.

const SW = 2 // stroke width

// ---- Cars ----
const Screen = () => (
  <g>
    <rect x="-70" y="4" width="96" height="54" rx="6" />
    <rect x="-62" y="12" width="80" height="38" rx="2" fill="none" />
    <path d="M-22 58 V68 M-36 68 H-8" fill="none" />
    <circle cx="62" cy="36" r="30" />
    <circle cx="62" cy="36" r="9" />
    <path d="M32 36 H53 M71 36 H92 M62 45 V66" fill="none" />
  </g>
)
const Body = () => (
  <g>
    <path d="M-110 74 V54 Q-110 46 -100 45 L-62 41 L-34 12 Q-30 8 -22 8 H66 Q74 8 78 14 L96 41 Q110 43 110 54 V74 Z" />
    <path d="M-28 16 L-50 40 H4 V16 Z M12 16 V40 H86 L74 18 Q72 16 68 16 Z" fill="none" />
    <path d="M-62 74 A22 22 0 0 1 -18 74 M50 74 A22 22 0 0 1 94 74" fill="var(--card)" />
  </g>
)
const Sensors = () => (
  <g>
    <rect x="-60" y="10" width="44" height="26" rx="4" />
    <path d="M-10 14 Q0 23 -10 32 M-2 8 Q14 23 -2 38 M6 2 Q28 23 6 44" fill="none" />
    <rect x="34" y="12" width="30" height="22" rx="4" />
    <circle cx="49" cy="23" r="7" fill="none" />
  </g>
)
const Engine = () => (
  <g>
    {[-60, -30, 0, 30].map((x) => (
      <g key={x}>
        <rect x={x + 4} y="0" width="20" height="16" rx="3" />
        <path d={`M${x + 14} 16 V26`} fill="none" />
      </g>
    ))}
    <path d="M-76 26 H66 V72 Q66 78 60 78 H-70 Q-76 78 -76 72 Z" />
    <path d="M-62 44 H52 M-62 58 H52" fill="none" />
    <circle cx="86" cy="58" r="16" />
    <circle cx="86" cy="58" r="5" fill="none" />
  </g>
)
const Battery = () => (
  <g>
    <circle cx="-86" cy="26" r="22" />
    <circle cx="-86" cy="26" r="8" fill="none" />
    <path d="M-86 2 V-2 M-86 50 V54 M-110 26 H-114 M-62 26 H-58" fill="none" />
    <rect x="-50" y="6" width="160" height="40" rx="5" />
    {[-18, 14, 46, 78].map((x) => (
      <path key={x} d={`M${x} 10 V42`} fill="none" />
    ))}
    <path d="M-40 26 h8 M-36 22 v8 M96 26 h8" fill="none" />
  </g>
)
const Suspension = () => (
  <g>
    {[-74, 74].map((x) => (
      <g key={x}>
        <path d={`M${x} 0 l12 6 l-24 6 l24 6 l-24 6 l24 6 l-12 6 V44`} fill="none" />
        <circle cx={x} cy="66" r="24" />
        <circle cx={x} cy="66" r="10" fill="var(--card)" />
      </g>
    ))}
    <path d="M-50 66 H50" fill="none" strokeWidth="5" />
  </g>
)
const Frame = () => (
  <g>
    <rect x="-120" y="0" width="240" height="14" rx="3" />
    <rect x="-120" y="26" width="240" height="14" rx="3" />
    {[-96, -32, 32, 96].map((x) => (
      <rect key={x} x={x - 6} y="12" width="12" height="16" />
    ))}
  </g>
)

// ---- Air fryers ----
const Panel = () => (
  <g>
    <rect x="-70" y="0" width="140" height="34" rx="6" />
    <rect x="-56" y="8" width="44" height="18" rx="2" fill="var(--card)" />
    <circle cx="18" cy="17" r="7" fill="none" />
    <circle cx="46" cy="17" r="7" fill="none" />
  </g>
)
const Fan = () => (
  <g>
    <rect x="-22" y="0" width="44" height="30" rx="4" />
    <path d="M0 30 V38" fill="none" />
    <ellipse cx="0" cy="48" rx="70" ry="12" />
    {[-50, -25, 0, 25, 50].map((x) => (
      <path key={x} d={`M0 48 L${x} ${x === 0 ? 60 : 40}`} fill="none" />
    ))}
  </g>
)
const Coil = () => (
  <g fill="none">
    <path d="M-80 18 C-80 4 80 4 80 18 C80 32 -64 32 -64 18 C-64 8 64 8 64 18 C64 28 -48 28 -48 18 C-48 12 48 12 48 18" strokeWidth="4" />
    <path d="M48 18 H96" strokeWidth="4" />
  </g>
)
const Probe = () => (
  <g>
    <circle cx="-40" cy="14" r="10" />
    <path d="M-30 14 H60" fill="none" strokeWidth="4" />
    <path d="M60 14 L70 14" fill="none" />
  </g>
)
const Basket = () => (
  <g>
    <path d="M-76 4 H76 L66 74 Q64 80 58 80 H-58 Q-64 80 -66 74 Z" />
    {[-44, -14, 16, 46].map((x) => (
      <path key={x} d={`M${x} 16 V70`} fill="none" opacity=".6" />
    ))}
    <path d="M-70 34 H70 M-68 54 H68" fill="none" opacity=".6" />
    <path d="M76 22 H110 Q118 22 118 30 V40 Q118 48 110 48 H74" fill="none" strokeWidth="5" />
  </g>
)
const Housing = () => (
  <g>
    <path d="M-80 10 Q-80 0 -70 0 H70 Q80 0 80 10 L88 100 Q88 108 80 108 H-80 Q-88 108 -88 100 Z" />
    <rect x="-64" y="40" width="128" height="56" rx="8" fill="var(--card)" />
    <path d="M-60 16 H-20 M-60 24 H-20 M20 16 H60 M20 24 H60" fill="none" opacity=".6" />
  </g>
)
const Wrap = () => (
  <g>
    <path d="M-92 4 Q0 -6 92 4 L96 20 Q0 10 -96 20 Z" />
    <rect x="-14" y="6" width="28" height="7" rx="2" fill="currentColor" stroke="none" />
  </g>
)

// ---- Mandolines ----
const Pusher = () => (
  <g>
    <rect x="-22" y="0" width="44" height="14" rx="5" />
    <path d="M0 14 V26" fill="none" strokeWidth="5" />
    <path d="M-34 26 H34 L28 80 H-28 Z" />
    <path d="M-22 40 H22 M-20 56 H20" fill="none" opacity=".6" />
  </g>
)
const Dial = () => (
  <g>
    <circle cx="0" cy="22" r="20" />
    <path d="M0 22 L0 8" fill="none" />
    {Array.from({ length: 8 }, (_, i) => {
      const a = (Math.PI * (i + 2)) / 6
      return <path key={i} d={`M${Math.cos(a) * 25} ${22 - Math.sin(a) * 25} L${Math.cos(a) * 30} ${22 - Math.sin(a) * 30}`} fill="none" />
    })}
  </g>
)
const Blade = () => (
  <g>
    <path d="M-90 26 L-70 4 H90 L70 26 Z" />
    <path d="M-72 22 L-58 8 H84" fill="none" opacity=".6" />
  </g>
)
const Comb = () => (
  <g>
    <rect x="-80" y="0" width="160" height="12" rx="3" />
    {Array.from({ length: 13 }, (_, i) => -72 + i * 12).map((x) => (
      <path key={x} d={`M${x} 12 V30`} fill="none" />
    ))}
  </g>
)
const UprightFrame = () => (
  <g>
    <path d="M-60 90 L-30 6 Q-28 0 -22 0 H22 Q28 0 30 6 L60 90" fill="none" strokeWidth="5" />
    <path d="M-48 56 H48" fill="none" strokeWidth="5" />
    <circle cx="0" cy="56" r="7" />
    <path d="M-76 90 H-44 M44 90 H76" fill="none" strokeWidth="5" />
  </g>
)
const Tub = () => (
  <g>
    <path d="M-80 2 H80 L70 46 Q68 52 62 52 H-62 Q-68 52 -70 46 Z" />
    <path d="M-80 2 H80" fill="none" strokeWidth="4" />
  </g>
)

const PARTS = {
  cars: [
    { part: 'Controls / UI', D: Screen, w: 184, h: 70 },
    { part: 'Interior / Build', D: Body, w: 220, h: 76 },
    { part: 'Safety sensors', D: Sensors, w: 130, h: 46 },
    { part: 'Engine / Hybrid system', D: Engine, w: 204, h: 80 },
    { part: 'Transmission / Battery', D: Battery, w: 224, h: 54 },
    { part: 'Suspension / Steering', D: Suspension, w: 200, h: 92 },
    { part: 'Platform / Chassis', D: Frame, w: 240, h: 40 },
  ],
  airFryers: [
    { part: 'Controls / UI', D: Panel, w: 140, h: 34 },
    { part: 'Fan / Motor', D: Fan, w: 140, h: 62 },
    { part: 'Heating element', D: Coil, w: 192, h: 30 },
    { part: 'Thermostat / Sensor', D: Probe, w: 140, h: 28 },
    { part: 'Basket / Coating', D: Basket, w: 236, h: 82 },
    { part: 'Housing / Chassis', D: Housing, w: 176, h: 108 },
    { part: 'Finish / Branding', D: Wrap, w: 192, h: 22 },
  ],
  kitchenTools: [
    { part: 'Pusher / Chute', D: Pusher, w: 68, h: 80 },
    { part: 'Thickness control', D: Dial, w: 60, h: 46 },
    { part: 'Blade assembly', D: Blade, w: 180, h: 28 },
    { part: 'Cut styles', D: Comb, w: 160, h: 30 },
    { part: 'Frame / Folding', D: UprightFrame, w: 152, h: 92 },
    { part: 'Catch container', D: Tub, w: 160, h: 52 },
  ],
}

const TONES = {
  identical: { fill: 'var(--same-bg)', stroke: 'var(--same)' },
  tuned: { fill: 'var(--tuned-bg)', stroke: 'var(--tuned)' },
  unique: { fill: 'var(--unique-bg)', stroke: 'var(--unique)' },
  unverified: { fill: 'var(--card)', stroke: 'var(--muted)' },
}

export default function ExplodedView({ kind, components, onSelect, className = '' }) {
  const [exploded, setExploded] = useState(true)
  const [focus, setFocus] = useState(null)
  const byName = Object.fromEntries(components.map((c) => [c.name, c]))
  const parts = (PARTS[kind] ?? []).filter((p) => byName[p.part])

  // Stack top to bottom. The frame is sized to the exploded stack so collapsing doesn't rescale it.
  const stack = (gap) => {
    const out = []
    for (const p of parts) {
      const prev = out.at(-1)
      out.push({ ...p, y: prev ? prev.y + prev.h + gap : 0 })
    }
    return out
  }
  const placed = stack(exploded ? 26 : 2)
  const full = stack(26)
  const height = full.at(-1).y + full.at(-1).h
  const half = Math.max(...parts.map((p) => p.w)) / 2
  const labelX = half + 40

  // Labels sit level with their part, nudged apart so none overlap.
  const labels = []
  for (const p of placed) {
    const anchor = [p.w / 2 + 4, p.y + p.h / 2]
    const prev = labels.at(-1)
    labels.push({ p, anchor, ly: prev ? Math.max(anchor[1], prev.ly + 24) : anchor[1] })
  }

  const inView = components.filter((c) => parts.some((p) => p.part === c.name))
  const shared = inView.filter((c) => c.status === 'identical' || c.status === 'tuned').length
  const unverified = inView.filter((c) => c.status === 'unverified').length

  return (
    <figure className={`rounded-xl border border-line bg-card p-4 sm:p-5 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <figcaption className="text-sm font-semibold">
          Exploded view{' '}
          <span className="font-normal text-muted">
            · {unverified ? `${unverified} of ${parts.length} parts look alike, none verified yet` : `${shared} of ${parts.length} major parts shared`}
          </span>
        </figcaption>
        <button
          onClick={() => setExploded((e) => !e)}
          aria-pressed={exploded}
          className="min-h-9 rounded-md px-2 text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ink"
        >
          {exploded ? 'Collapse' : 'Explode'}
        </button>
      </div>
      <svg
        viewBox={`${-half - 14} -12 ${labelX + 170 + half + 14} ${height + 24}`}
        className="mt-2 h-[min(460px,90vw)] w-full"
        role="img"
        aria-label={`Exploded view: ${parts.map((p) => `${p.part}, ${STATUS[byName[p.part].status].label}`).join('; ')}`}
      >
        <line x1="0" x2="0" y1="-6" y2={height + 6} stroke="var(--line)" strokeDasharray="3 5" />
        {placed.map((p) => {
          const tone = TONES[byName[p.part].status]
          return (
            <g
              key={p.part}
              transform={`translate(0 ${p.y})`}
              fill={tone.fill}
              stroke={tone.stroke}
              color={tone.stroke}
              strokeWidth={SW}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={focus && focus !== p.part ? 0.3 : 1}
              style={{ transition: 'opacity .2s' }}
            >
              <p.D />
            </g>
          )
        })}
        {labels.map(({ p, anchor, ly }) => {
          const c = byName[p.part]
          return (
            <g
              key={p.part}
              tabIndex={onSelect ? 0 : -1}
              role={onSelect ? 'button' : undefined}
              aria-label={onSelect ? `${p.part}: show details` : undefined}
              onMouseEnter={() => setFocus(p.part)}
              onMouseLeave={() => setFocus(null)}
              onFocus={() => setFocus(p.part)}
              onBlur={() => setFocus(null)}
              onClick={() => onSelect?.(p.part)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect?.(p.part)}
              className={onSelect ? 'cursor-pointer outline-none' : ''}
            >
              <polyline
                points={`${anchor[0]},${anchor[1]} ${labelX - 22},${ly} ${labelX - 10},${ly}`}
                fill="none"
                stroke={focus === p.part ? 'var(--ink)' : 'var(--muted)'}
                strokeWidth=".8"
                strokeDasharray="2 3"
              />
              <circle cx={anchor[0]} cy={anchor[1]} r="2.5" fill="var(--ink)" />
              <rect x={labelX - 6} y={ly - 15} width="170" height="30" fill="transparent" />
              <circle cx={labelX + 2} cy={ly} r="5" fill={TONES[c.status].stroke} />
              <text x={labelX + 13} y={ly + 5} fontSize="16" fontWeight={focus === p.part ? 700 : 500} fill="var(--ink)">
                {p.part.split(' /')[0]}
              </text>
            </g>
          )
        })}
      </svg>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {Object.entries(STATUS)
          .filter(([k]) => inView.some((c) => c.status === k))
          .map(([k, s]) => (
            <li key={k} className="flex items-center gap-1.5">
              <span className={`size-2.5 rounded-sm ${s.dot}`} />
              {s.label}
            </li>
          ))}
      </ul>
    </figure>
  )
}
