import clsx from 'clsx'

/** A single LEGO part drawn as a 2×2 brick in its colour. */
export function PartSwatch({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect x="4" y="12" width="32" height="24" rx="3" fill={color} stroke="rgba(0,0,0,.18)" />
      {[12, 28].map((cx) => (
        <g key={cx}>
          <rect x={cx - 5} y="6" width="10" height="8" rx="2" fill={color} stroke="rgba(0,0,0,.18)" />
          <rect x={cx - 5} y="6" width="10" height="3" rx="1.5" fill="rgba(255,255,255,.25)" />
        </g>
      ))}
      <rect x="4" y="12" width="32" height="5" rx="2" fill="rgba(255,255,255,.18)" />
    </svg>
  )
}

/** Cover art for a MOC without a photo: a stud mosaic in the model's main colours. */
export function MocMosaic({ palette, seed, className }: { palette: string[]; seed: number; className?: string }) {
  const colors = palette.length ? palette : ['#ffd500', '#e3000b', '#0057a8']
  const cols = 8, rows = 6
  let x = seed * 9301 + 49297
  const rnd = () => ((x = (x * 9301 + 49297) % 233280) / 233280)
  const cells = Array.from({ length: cols * rows }, (_, i) => {
    // bias towards the first (most used) colours
    const r = rnd()
    const idx = Math.min(colors.length - 1, Math.floor(r * r * colors.length))
    return { i, color: colors[idx] }
  })
  return (
    <svg viewBox={`0 0 ${cols * 10} ${rows * 10}`} className={clsx('block', className)} preserveAspectRatio="xMidYMid slice" aria-hidden>
      {cells.map(({ i, color }) => {
        const cx = (i % cols) * 10 + 5, cy = Math.floor(i / cols) * 10 + 5
        return (
          <g key={i}>
            <rect x={cx - 5} y={cy - 5} width="10" height="10" fill={color} />
            <circle cx={cx} cy={cy} r="3.2" fill={color} stroke="rgba(0,0,0,.15)" strokeWidth=".6" />
            <circle cx={cx - 0.8} cy={cy - 0.8} r="1.4" fill="rgba(255,255,255,.28)" />
          </g>
        )
      })}
    </svg>
  )
}
