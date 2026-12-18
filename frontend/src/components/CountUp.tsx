import { useEffect, useRef } from 'react'
import { animate, useInView } from 'motion/react'
import { formatNumber } from '../lib/format'

export function CountUp({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  useEffect(() => {
    if (!inView || !ref.current) return
    const controls = animate(0, to, {
      duration: 1.6,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = formatNumber(Math.round(v)) + suffix
      },
    })
    return () => controls.stop()
  }, [inView, to, suffix])
  return <span ref={ref}>0{suffix}</span>
}
