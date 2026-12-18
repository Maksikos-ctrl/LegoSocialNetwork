import { Star } from 'lucide-react'
import clsx from 'clsx'
import { useT } from '../i18n'

export function Stars({ value, size = 14, className }: { value: number; size?: number; className?: string }) {
  const t = useT()
  return (
    <span className={clsx('inline-flex items-center gap-0.5', className)} aria-label={t('common.rating', { value })}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
          <Star size={size} className="absolute inset-0 text-black/15" fill="currentColor" strokeWidth={0} />
          <span className="absolute inset-0 overflow-hidden" style={{ width: `${Math.max(0, Math.min(1, value - i + 1)) * 100}%` }}>
            <Star size={size} className="text-amber-400" fill="currentColor" strokeWidth={0} />
          </span>
        </span>
      ))}
    </span>
  )
}
