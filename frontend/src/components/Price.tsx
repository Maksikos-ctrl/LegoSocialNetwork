import clsx from 'clsx'
import { formatPrice } from '../lib/format'

export function Price({ price, oldPrice, size = 'md' }: { price: number; oldPrice?: number | null; size?: 'md' | 'lg' }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className={clsx('font-display font-bold tracking-tight', size === 'lg' ? 'text-3xl' : 'text-lg', oldPrice && 'text-brick-red')}>
        {formatPrice(price)}
      </span>
      {oldPrice ? <span className="text-sm text-black/40 line-through">{formatPrice(oldPrice)}</span> : null}
    </div>
  )
}
