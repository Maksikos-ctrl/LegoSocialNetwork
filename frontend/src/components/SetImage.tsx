import { useState } from 'react'
import clsx from 'clsx'
import { Brick } from './Brick'

type Props = { src: string | null; alt: string; className?: string; color?: string }

/** Product image with a skeleton while loading and a brick placeholder if the CDN fails. */
export function SetImage({ src, alt, className, color = '#ffd500' }: Props) {
  const [state, setState] = useState<'loading' | 'ok' | 'error'>(src ? 'loading' : 'error')
  return (
    <div className={clsx('@container relative flex items-center justify-center', className)}>
      {state === 'loading' && <div className="skeleton absolute inset-4" />}
      {state === 'error' ? (
        <div className="flex w-full flex-col items-center gap-2 opacity-80">
          <Brick color={color} studs={3} className="w-3/5 max-w-24 drop-shadow-lg" />
          <span className="hidden px-2 text-center text-xs font-medium text-black/40 @[10rem]:block">{alt}</span>
        </div>
      ) : (
        <img
          src={src ?? undefined}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setState('ok')}
          onError={() => setState('error')}
          className={clsx(
            'max-h-full max-w-full object-contain mix-blend-multiply transition-opacity duration-500',
            state === 'ok' ? 'opacity-100' : 'opacity-0',
          )}
        />
      )}
    </div>
  )
}
