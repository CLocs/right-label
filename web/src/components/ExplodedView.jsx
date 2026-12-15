import { useState } from 'react'
import { STATUS } from '../data/comparisons.js'

// Stylized isometric exploded view: one layer per physical subsystem, colored by
// whether the two products share it. Shapes are schematic, not to scale.
const LAYERS = {
  cars: [
    { part: 'Controls / UI', shape: 'screen', w: 70, d: 10, h: 44 },
    { part: 'Interior / Build', shape: 'cabin', w: 210, d: 120, h: 34 },
    { part: 'Safety sensors', shape: 'box', w: 40, d: 26, h: 18, x: 120 },
    { part: 'Engine / Hybrid system', shape: 'engine', w: 90, d: 74, h: 40, x: 64 },
    { part: 'Transmission / Battery', shape: 'box', w: 150, d: 70, h: 16, x: -20 },
    { part: 'Suspension / Steering', shape: 'wheels', w: 220, d: 128, h: 8 },
    { part: 'Platform / Chassis', shape: 'frame', w: 240, d: 120, h: 10 },
  ],
  airFryers: [
    { part: 'Controls / UI', shape: 'screen', w: 70, d: 10, h: 34 },
    { part: 'Fan / Motor', shape: 'cyl', r: 42, h: 26 },
    { part: 'Heating element', shape: 'coil', r: 52, h: 8 },
    { part: 'Thermostat / Sensor', shape: 'cyl', r: 10, h: 22, x: 60 },
    { part: 'Basket / Coating', shape: 'basket', w: 120, d: 120, h: 50 },
    { part: 'Housing / Chassis', shape: 'box', w: 160, d: 150, h: 40 },
    { part: 'Finish / Branding', shape: 'wrap', w: 176, d: 166, h: 6 },
  ],
  kitchenTools: [
    { part: 'Pusher / Chute', shape: 'cyl', r: 30, h: 36 },
    { part: 'Thickness control', shape: 'cyl', r: 14, h: 10, x: 80 },
    { part: 'Blade assembly', shape: 'box', w: 120, d: 70, h: 6 },
    { part: 'Cut styles', shape: 'box', w: 110, d: 60, h: 10 },
    { part: 'Frame / Folding', shape: 'box', w: 150, d: 90, h: 30 },
    { part: 'Catch container', shape: 'box', w: 140, d: 84, h: 24 },
  ],
}

const C = Math.cos(Math.PI / 6)
const S = 0.5
const iso = (x, y, z) => [(x - y) * C, (x + y) * S - z]
const pts = (list) => list.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')

function Box({ x = 0, y = 0, z, w, d, h, tone, cut }) {
  const [x0, x1, y0, y1] = [x - w / 2, x + w / 2, y - d / 2, y + d / 2]
  const top = [iso(x0, y0, z + h), iso(x1, y0, z + h), iso(x1, y1, z + h), iso(x0, y1, z + h)]
  const left = [iso(x0, y1, z + h), iso(x1, y1, z + h), iso(x1, y1, z), iso(x0, y1, z)]
  const right = [iso(x1, y0, z + h), iso(x1, y1, z + h), iso(x1, y1, z), iso(x1, y0, z)]
  return (
    <g>
      <polygon points={pts(left)} fill={tone.side} fillOpacity=".85" />
      <polygon points={pts(right)} fill={tone.side} fillOpacity=".6" />
      <polygon points={pts(top)} fill={cut ? 'none' : tone.top} />
      {cut && <polygon points={pts(top)} fill={tone.top} fillOpacity=".35" />}
    </g>
  )
}

function Cyl({ x = 0, y = 0, z, r, h, tone, ring }) {
  const [cx, cyTop] = iso(x, y, z + h)
  const [, cyBot] = iso(x, y, z)
  const rx = r * C * Math.SQRT2
  const ry = r * S * Math.SQRT2
  if (ring)
    return (
      <g fill="none" stroke={tone.side} strokeWidth="5">
        <ellipse cx={cx} cy={cyTop} rx={rx} ry={ry} />
        <ellipse cx={cx} cy={cyTop} rx={rx * 0.62} ry={ry * 0.62} />
        <ellipse cx={cx} cy={cyTop} rx={rx * 0.28} ry={ry * 0.28} />
      </g>
    )
  return (
    <g>
      <path d={`M${cx - rx},${cyTop} V${cyBot} A${rx},${ry} 0 0 0 ${cx + rx},${cyBot} V${cyTop} Z`} fill={tone.side} fillOpacity=".8" />
      <ellipse cx={cx} cy={cyTop} rx={rx} ry={ry} fill={tone.top} />
    </g>
  )
}

function Layer({ L, z, tone }) {
  const x = L.x ?? 0
  switch (L.shape) {
    case 'cyl':
      return <Cyl x={x} z={z} r={L.r} h={L.h} tone={tone} />
    case 'coil':
      return <Cyl x={x} z={z} r={L.r} h={L.h} tone={tone} ring />
    case 'wheels':
      // Two axles with a wheel at each end, painted back to front.
      return (
        <g>
          {[-1, 1].map((sx) => (
            <g key={sx}>
              <Cyl x={sx * L.w * 0.36} y={-L.d * 0.5} z={z - 10} r={16} h={18} tone={tone} />
              <Box z={z} x={sx * L.w * 0.36} w={L.w * 0.06} d={L.d} h={L.h} tone={tone} />
              <Cyl x={sx * L.w * 0.36} y={L.d * 0.5} z={z - 10} r={16} h={18} tone={tone} />
            </g>
          ))}
        </g>
      )
    case 'frame':
      // Ladder frame: back rail, cross members, front rail.
      return (
        <g>
          <Box z={z} w={L.w} d={L.d * 0.14} h={L.h} y={-L.d * 0.36} tone={tone} />
          {[-0.4, 0, 0.4].map((f) => (
            <Box key={f} z={z} x={f * L.w} w={L.w * 0.07} d={L.d * 0.58} h={L.h} tone={tone} />
          ))}
          <Box z={z} w={L.w} d={L.d * 0.14} h={L.h} y={L.d * 0.36} tone={tone} />
        </g>
      )
    case 'engine':
      return (
        <g>
          <Box x={x} z={z} w={L.w} d={L.d} h={L.h} tone={tone} />
          {[-1, -0.33, 0.33, 1].map((f) => (
            <Cyl key={f} x={x + f * L.w * 0.32} z={z + L.h} r={8} h={8} tone={tone} />
          ))}
        </g>
      )
    case 'cabin':
      return (
        <g>
          <Box z={z} w={L.w} d={L.d} h={L.h} tone={tone} cut />
          <Box z={z + L.h} x={-L.w * 0.08} w={L.w * 0.56} d={L.d * 0.86} h={L.h * 0.9} tone={tone} cut />
        </g>
      )
    case 'basket':
      return (
        <g>
          <Box z={z} w={L.w} d={L.d} h={L.h} tone={tone} cut />
          <Box z={z + L.h * 0.4} x={L.w / 2 + 18} w={36} d={18} h={12} tone={tone} />
        </g>
      )
    case 'wrap':
      return <Box z={z} w={L.w} d={L.d} h={L.h} tone={tone} cut />
    default:
      return <Box x={x} z={z} w={L.w} d={L.d} h={L.h} tone={tone} />
  }
}

const TONES = {
  identical: { top: 'var(--same-bg)', side: 'var(--same)' },
  tuned: { top: 'var(--tuned-bg)', side: 'var(--tuned)' },
  unique: { top: 'var(--unique-bg)', side: 'var(--unique)' },
  unverified: { top: 'var(--line)', side: 'var(--muted)' },
}
const toneOf = (status) => TONES[status]

export default function ExplodedView({ kind, components, onSelect, className = '' }) {
  const [exploded, setExploded] = useState(true)
  const [focus, setFocus] = useState(null)
  const byName = Object.fromEntries(components.map((c) => [c.name, c]))
  const layers = LAYERS[kind].filter((L) => byName[L.part])

  // Stack bottom-up; the top of the list is the top of the stack.
  const stack = (gap) => {
    const out = []
    for (const L of [...layers].reverse()) {
      const prev = out.at(-1)
      const z = prev ? prev.z + prev.height + gap : 0
      out.push({ L, z, height: L.shape === 'cabin' ? L.h * 1.9 : L.h })
    }
    return out
  }
  const placed = stack(exploded ? 30 : 2)
  const topZ = placed.at(-1).z + placed.at(-1).height

  // Fit the view to the exploded stack, so collapsing doesn't rescale it.
  const half = (L) => [(L.w ?? L.r * 2.4) / 2 + Math.abs(L.x ?? 0), (L.d ?? L.r * 2.4) / 2 + 16]
  const right = (L, z) => iso(half(L)[0], -half(L)[1], z)
  const full = stack(30)
  const yMin = Math.min(...full.map(({ L, z, height }) => iso(-half(L)[0], -half(L)[1], z + height)[1])) - 12
  const yMax = Math.max(...full.map(({ L, z }) => iso(half(L)[0], half(L)[1], z - 12)[1])) + 12
  const xMin = Math.min(...full.map(({ L }) => iso(-half(L)[0], half(L)[1], 0)[0])) - 8
  const labelX = Math.max(...full.map(({ L, z }) => right(L, z)[0])) + 28
  const xMax = labelX + 150

  // Labels sit at their part's height, nudged apart so none overlap.
  const labels = []
  for (const { L, z } of [...placed].reverse()) {
    const anchor = iso((L.x ?? 0) + (L.w ?? L.r * 1.7) / 2, -(L.d ?? L.r * 1.7) / 2, z + (L.h ?? 0) / 2)
    const prev = labels.at(-1)
    labels.push({ L, anchor, ly: prev ? Math.max(anchor[1], prev.ly + 22) : anchor[1] })
  }
  const inView = components.filter((c) => layers.some((L) => L.part === c.name))
  const shared = inView.filter((c) => c.status === 'identical' || c.status === 'tuned').length
  const unverified = inView.filter((c) => c.status === 'unverified').length

  return (
    <figure className={`rounded-xl border border-line bg-card p-4 sm:p-5 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <figcaption className="text-sm font-semibold">
          Exploded view <span className="font-normal text-muted">
            · {unverified ? `${unverified} of ${layers.length} parts look alike, none verified yet` : `${shared} of ${layers.length} major parts shared`}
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
        viewBox={`${xMin} ${yMin} ${xMax - xMin} ${yMax - yMin}`}
        className="mt-2 h-[min(460px,90vw)] w-full"
        role="img"
        aria-label={`Exploded view: ${layers.map((L) => `${L.part}, ${STATUS[byName[L.part].status].label}`).join('; ')}`}
      >
        <line x1="0" x2="0" y1={iso(0, 0, topZ)[1]} y2={iso(0, 0, 0)[1]} stroke="var(--line)" strokeDasharray="3 5" />
        {placed.map(({ L, z: lz }) => {
          const c = byName[L.part]
          const dim = focus && focus !== L.part
          return (
            <g key={L.part} style={{ transition: 'opacity .2s' }} opacity={dim ? 0.35 : 1}>
              <Layer L={L} z={lz} tone={toneOf(c.status)} />
            </g>
          )
        })}
        {labels.map(({ L, anchor, ly }) => {
          const c = byName[L.part]
          const label = L.part.split(' /')[0]
          return (
            <g
              key={L.part}
              tabIndex={onSelect ? 0 : -1}
              role={onSelect ? 'button' : undefined}
              aria-label={onSelect ? `${L.part}: show details` : undefined}
              onMouseEnter={() => setFocus(L.part)}
              onMouseLeave={() => setFocus(null)}
              onFocus={() => setFocus(L.part)}
              onBlur={() => setFocus(null)}
              onClick={() => onSelect?.(L.part)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect?.(L.part)}
              className={onSelect ? 'cursor-pointer outline-none' : ''}
            >
              <polyline
                points={`${anchor[0] + 4},${anchor[1]} ${labelX - 22},${ly} ${labelX - 10},${ly}`}
                fill="none"
                stroke={focus === L.part ? 'var(--ink)' : 'var(--muted)'}
                strokeWidth=".8"
                strokeDasharray="2 3"
              />
              <circle cx={anchor[0] + 4} cy={anchor[1]} r="2.5" fill="var(--ink)" />
              <rect x={labelX - 6} y={ly - 15} width="150" height="30" fill="transparent" />
              <circle cx={labelX + 2} cy={ly} r="4.5" fill={toneOf(c.status).side} />
              <text x={labelX + 12} y={ly + 4.5} fontSize="15" fontWeight={focus === L.part ? 700 : 500} fill="var(--ink)">
                {label}
              </text>
            </g>
          )
        })}
      </svg>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {Object.entries(STATUS).filter(([k]) => inView.some((c) => c.status === k)).map(([k, s]) => (
          <li key={k} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-sm ${s.dot}`} />
            {s.label}
          </li>
        ))}
      </ul>
    </figure>
  )
}
