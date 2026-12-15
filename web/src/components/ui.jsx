import { STATUS } from '../data/comparisons.js'

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-display text-xl font-bold tracking-tight">
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
        <rect x="1" y="5" width="24" height="16" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
        <rect x="13" y="5" width="12" height="16" rx="0" fill="currentColor" />
        <circle cx="7" cy="13" r="2" fill="currentColor" />
      </svg>
      Right Label
    </span>
  )
}

export function Pill({ status }) {
  const s = STATUS[status]
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 font-mono text-xs font-medium ${s.pill}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  )
}

export function SuvDrawing() {
  return (
    <svg viewBox="0 0 240 100" className="h-24 w-auto" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M10 72 V54 Q10 46 18 45 L52 42 L76 16 Q80 12 88 12 H190 Q198 12 202 18 L216 42 Q226 44 228 52 V72" />
      <path d="M10 72 H40 M84 72 H160 M204 72 H228" />
      <path d="M82 20 L62 42 H126 V20 Z M132 20 V42 H206 L196 22 Q194 20 190 20 Z" />
      <path d="M86 8 H186" />
      <circle cx="62" cy="72" r="18" /><circle cx="62" cy="72" r="8" />
      <circle cx="182" cy="72" r="18" /><circle cx="182" cy="72" r="8" />
      <path d="M4 94 H236" strokeDasharray="3 4" opacity=".5" />
    </svg>
  )
}

export function FryerDrawing() {
  return (
    <svg viewBox="0 0 120 100" className="h-24 w-auto" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M26 14 Q26 6 34 6 H86 Q94 6 94 14 L100 88 Q100 94 94 94 H26 Q20 94 20 88 Z" />
      <rect x="40" y="14" width="40" height="14" rx="3" />
      <circle cx="60" cy="21" r="3" />
      <path d="M24 52 H96" />
      <path d="M44 66 H76 Q80 66 80 70 V74 Q80 78 76 78 H44 Q40 78 40 74 V70 Q40 66 44 66 Z" />
      <path d="M30 36 H40 M30 42 H40 M80 36 H90 M80 42 H90" opacity=".6" />
    </svg>
  )
}

export function Drawing({ kind }) {
  return kind === 'cars' ? <SuvDrawing /> : <FryerDrawing />
}
