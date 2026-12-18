import type { CSSProperties } from 'react'

type Props = { color?: string; studs?: number; className?: string; style?: CSSProperties }

/** A 2D LEGO-style brick drawn in SVG. */
export function Brick({ color = '#ffd500', studs = 2, className, style }: Props) {
  const width = studs * 40
  return (
    <svg viewBox={`0 0 ${width} 56`} className={className} style={style} aria-hidden>
      {Array.from({ length: studs }, (_, i) => (
        <g key={i}>
          <rect x={i * 40 + 9} y={2} width={22} height={12} rx={4} fill={color} />
          <rect x={i * 40 + 9} y={2} width={22} height={5} rx={2.5} fill="#fff" opacity={0.25} />
        </g>
      ))}
      <rect x={0} y={12} width={width} height={44} rx={7} fill={color} />
      <rect x={0} y={12} width={width} height={8} rx={4} fill="#fff" opacity={0.22} />
      <rect x={0} y={44} width={width} height={12} rx={6} fill="#000" opacity={0.14} />
    </svg>
  )
}
