import clsx from 'clsx'
import type { Collector } from '../lib/types'

/** A round brick-coloured avatar with the collector's initial and a stud on top. */
export function Avatar({ collector, size = 40, className }: { collector: Pick<Collector, 'name' | 'avatarColor'>; size?: number; className?: string }) {
  const color = collector.avatarColor ?? '#ffd500'
  return (
    <span
      className={clsx('relative inline-grid shrink-0 place-items-center rounded-2xl font-display font-black text-coal', className)}
      style={{ width: size, height: size, background: color, fontSize: size * 0.42, color: isDark(color) ? '#fff' : '#14110f' }}
      aria-hidden
    >
      <span
        className="absolute left-1/2 -translate-x-1/2 rounded-md"
        style={{ top: -size * 0.12, width: size * 0.38, height: size * 0.16, background: color, filter: 'brightness(0.92)' }}
      />
      {collector.name.trim().charAt(0).toUpperCase()}
    </span>
  )
}

function isDark(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  return 0.299 * r + 0.587 * g + 0.114 * b < 150
}
