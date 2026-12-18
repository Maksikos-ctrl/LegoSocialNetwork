import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { localeOf, useLang } from '../../i18n'

export type Point = { date: string; value: number }

const H = 220, PAD = { top: 12, right: 12, bottom: 26, left: 48 }

/** About four round gridlines (1, 2 or 5 × 10^n apart); whole numbers for counts. */
function niceTicks(max: number, integer: boolean) {
  const raw = Math.max(max, integer ? 4 : 1) / 4
  const exp = Math.pow(10, Math.floor(Math.log10(raw)))
  let step = [1, 2, 5, 10].map((m) => m * exp).find((v) => v >= raw) ?? 10 * exp
  if (integer) step = Math.max(1, Math.round(step))
  const top = Math.max(step, Math.ceil(max / step) * step)
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
}

/** The chart draws in real pixels, so labels keep their size on narrow cards. */
function useWidth() {
  const ref = useRef<HTMLElement>(null)
  const [width, setWidth] = useState(640)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.round(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

function useFormatters() {
  const lang = useLang((s) => s.lang)
  const locale = localeOf(lang)
  return useMemo(() => ({
    day: (d: string) => new Date(d + 'T00:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'short' }),
    compact: (v: number) => new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(v),
  }), [locale])
}

type ChartProps = {
  data: Point[]
  label: string
  format: (v: number) => string
  color?: string
}

/**
 * One series over time: an area for money, bars for counts. Hover (or focus and use the arrow keys)
 * shows the exact day and value; the axis stays recessive.
 */
export function TimeChart({ data, label, format, color = "#0057a8", kind = "area", tableLabel }: ChartProps & { kind?: "area" | "bar"; tableLabel?: string }) {
  const id = useId()
  const f = useFormatters()
  const [figure, W] = useWidth()
  const [active, setActive] = useState<number | null>(null)
  const ticks = niceTicks(Math.max(...data.map((d) => d.value), 0), kind === 'bar')
  const max = ticks[ticks.length - 1]
  const iw = W - PAD.left - PAD.right, ih = H - PAD.top - PAD.bottom
  const step = iw / Math.max(data.length, 1)
  const x = (i: number) => PAD.left + step * i + step / 2
  const y = (v: number) => PAD.top + ih - (v / max) * ih
  const labelEvery = Math.ceil(data.length / Math.max(2, Math.floor(W / 110)))

  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join('')
  const area = data.length ? `${line}L${x(data.length - 1)},${y(0)}L${x(0)},${y(0)}Z` : ''
  const barW = Math.max(2, step - 2)
  const a = active != null ? data[active] : null

  return (
    <figure ref={figure} className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-none select-none" role="img" aria-label={label} tabIndex={0}
        onMouseLeave={() => setActive(null)} onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') setActive((i) => Math.min(data.length - 1, (i ?? -1) + 1))
          if (e.key === 'ArrowLeft') setActive((i) => Math.max(0, (i ?? data.length) - 1))
        }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          const px = ((e.clientX - r.left) / r.width) * W
          setActive(Math.max(0, Math.min(data.length - 1, Math.floor((px - PAD.left) / step))))
        }}>
        <defs>
          <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity=".22" />
            <stop offset="1" stopColor={color} stopOpacity=".02" />
          </linearGradient>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 0.25 : 0.08} />
            <text x={PAD.left - 8} y={y(v)} dy="0.32em" textAnchor="end" className="fill-black/60 text-[11px]">{f.compact(v)}</text>
          </g>
        ))}
        {data.map((d, i) => i % labelEvery === 0 && (
          <text key={d.date} x={x(i)} y={H - 6} textAnchor="middle" className="fill-black/60 text-[11px]">{f.day(d.date)}</text>
        ))}
        {kind === 'area' ? (
          <>
            <path d={area} fill={`url(#${id}-fill)`} />
            <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          </>
        ) : data.map((d, i) => {
          const h = y(0) - y(d.value)
          return h > 0 && <path key={d.date} fill={color} opacity={active == null || active === i ? 1 : 0.45}
            d={`M${x(i) - barW / 2},${y(0)}v${-(h - Math.min(4, h))}q0,${-Math.min(4, h)} ${Math.min(4, barW / 2)},${-Math.min(4, h)}h${barW - 2 * Math.min(4, barW / 2)}q${Math.min(4, barW / 2)},0 ${Math.min(4, barW / 2)},${Math.min(4, h)}v${h - Math.min(4, h)}z`} />
        })}
        {a && (
          <g pointerEvents="none">
            <line x1={x(active!)} x2={x(active!)} y1={PAD.top} y2={y(0)} stroke="currentColor" strokeOpacity=".3" strokeDasharray="3 3" />
            {kind === 'area' && <circle cx={x(active!)} cy={y(a.value)} r={5} fill={color} stroke="var(--color-white)" strokeWidth={2} />}
          </g>
        )}
      </svg>
      {a && (
        <div className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-xl bg-ink px-3 py-1.5 text-xs text-white shadow-lg"
          style={{ left: `${(x(active!) / W) * 100}%` }}>
          <b className="block">{format(a.value)}</b>{f.day(a.date)}
        </div>
      )}
      <details className="mt-2 text-xs text-black/60">
        <summary className="cursor-pointer select-none">{tableLabel ?? label}</summary>
        <table className="mt-2 w-full max-w-sm">
          <tbody>{data.map((d) => <tr key={d.date}><td className="py-0.5">{f.day(d.date)}</td><td className="text-right tabular-nums">{format(d.value)}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  )
}

/** Magnitudes by category: one hue, longest first, value printed at the end of each bar. */
export function BarList({ rows, format }: { rows: { label: string; value: number }[]; format: (v: number) => string }) {
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate text-black/70" title={r.label}>{r.label}</span>
          <span className="h-3 rounded-full bg-black/5"><span className="block h-3 rounded-full bg-brick-blue" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} /></span>
          <span className="tabular-nums font-semibold">{format(r.value)}</span>
        </li>
      ))}
    </ul>
  )
}
