import { STATUS } from '../data/comparisons.js'

// The mark is a tiny DNA Match chart: a big shared bar (green), a small tuned
// bar (amber) and a tiny bar of real difference (blue).
export function LogoMark({ size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 26" aria-hidden="true">
      <rect width="28" height="7" rx="2" fill="var(--same)" />
      <rect y="9.5" width="14" height="7" rx="2" fill="var(--tuned)" />
      <rect y="19" width="6" height="7" rx="2" fill="var(--unique)" />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight">
      <LogoMark />
      Right Label
    </span>
  )
}

export const TAGLINE = "See what's shared. Pay for what's different."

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

export function MandolineDrawing() {
  return (
    <svg viewBox="0 0 120 100" className="h-24 w-auto" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M30 90 L44 16 Q46 10 52 10 H70 Q76 10 78 16 L92 90" />
      <rect x="50" y="2" width="22" height="20" rx="3" />
      <path d="M61 22 V34" />
      <path d="M40 46 H82 M38 56 H84" />
      <path d="M46 46 L50 56 M56 46 L58 56 M66 46 L66 56 M76 46 L74 56" opacity=".6" />
      <rect x="24" y="74" width="74" height="16" rx="3" />
      <circle cx="92" cy="40" r="5" /><circle cx="94" cy="62" r="4" />
      <path d="M8 94 H112" strokeDasharray="3 4" opacity=".5" />
    </svg>
  )
}

const DRAWINGS = { cars: SuvDrawing, airFryers: FryerDrawing, kitchenTools: MandolineDrawing }

export function Drawing({ kind }) {
  const D = DRAWINGS[kind] ?? FryerDrawing
  return <D />
}
