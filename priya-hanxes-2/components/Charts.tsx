'use client'
import { useId } from 'react'

const INK = '#0a0a0a', GREYS = ['#0a0a0a', '#404040', '#737373', '#a3a3a3', '#d4d4d4']

/** Horizontal bar list — great for funnels & rankings. */
export function BarList({ data, suffix = '' }: { data: { label: string; value: number }[]; suffix?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="space-y-3">
      {data.map((d, i) => (
        <div key={i}>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium text-neutral-700">{d.label}</span>
            <span className="tabular-nums text-neutral-500">{d.value}{suffix}</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-100">
            <div className="h-full rounded-full transition-all duration-700"
              style={{ width: `${(d.value / max) * 100}%`, background: GREYS[i % GREYS.length], animation: 'barGrow .7s ease both' }} />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Donut for status breakdowns. */
export function Donut({ data, size = 168 }: { data: { label: string; value: number }[]; size?: number }) {
  const total = Math.max(1, data.reduce((s, d) => s + d.value, 0))
  const r = size / 2 - 14, c = 2 * Math.PI * r
  let offset = 0
  return (
    <div className="flex items-center gap-5">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#f0f0f0" strokeWidth="14" />
        {data.map((d, i) => {
          const frac = d.value / total, len = frac * c
          const el = <circle key={i} cx={size/2} cy={size/2} r={r} fill="none" stroke={GREYS[i % GREYS.length]} strokeWidth="14"
            strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} strokeLinecap="butt" style={{ transition: 'stroke-dasharray .8s ease' }} />
          offset += len
          return el
        })}
      </svg>
      <div className="space-y-1.5">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: GREYS[i % GREYS.length] }} />
            <span className="text-neutral-600">{d.label}</span>
            <span className="font-semibold tabular-nums">{d.value}</span>
            <span className="text-neutral-400">({Math.round((d.value / total) * 100)}%)</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Smooth line / area chart for timelines. */
export function LineChart({ points, height = 120 }: { points: { x: string; y: number }[]; height?: number }) {
  const id = useId()
  const W = 560, H = height, pad = 8
  const ys = points.map((p) => p.y); const max = Math.max(1, ...ys)
  const stepX = points.length > 1 ? (W - pad * 2) / (points.length - 1) : 0
  const coords = points.map((p, i) => [pad + i * stepX, H - pad - (p.y / max) * (H - pad * 2)])
  const path = coords.map((c, i) => `${i ? 'L' : 'M'}${c[0].toFixed(1)} ${c[1].toFixed(1)}`).join(' ')
  const area = `${path} L${(coords[coords.length-1]?.[0] ?? pad).toFixed(1)} ${H-pad} L${pad} ${H-pad} Z`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" preserveAspectRatio="none" style={{ height }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={INK} stopOpacity="0.12" /><stop offset="100%" stopColor={INK} stopOpacity="0" />
      </linearGradient></defs>
      {points.length > 0 && <path d={area} fill={`url(#${id})`} />}
      {points.length > 0 && <path d={path} fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
      {coords.map((c, i) => <circle key={i} cx={c[0]} cy={c[1]} r="2.5" fill={INK} />)}
    </svg>
  )
}
