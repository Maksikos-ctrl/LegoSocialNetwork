import { useMemo } from 'react'
import { motion } from 'motion/react'
import { Brick } from './Brick'

const COLORS = ['#ffd500', '#e3000b', '#0057a8', '#00852b', '#f97316', '#a855f7']

/** A one-shot burst of falling bricks. */
export function Confetti({ count = 60 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        delay: Math.random() * 0.6,
        duration: 2.2 + Math.random() * 1.8,
        rotate: (Math.random() - 0.5) * 720,
        color: COLORS[i % COLORS.length],
        size: 14 + Math.random() * 18,
        studs: 1 + (i % 3),
      })),
    [count],
  )
  return (
    <div className="pointer-events-none fixed inset-0 z-[80] overflow-hidden">
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          className="absolute -top-10"
          style={{ left: `${p.x}%`, width: p.size * p.studs }}
          initial={{ y: -60, rotate: 0, opacity: 1 }}
          animate={{ y: '110vh', rotate: p.rotate, opacity: [1, 1, 0] }}
          transition={{ duration: p.duration, delay: p.delay, ease: 'easeIn' }}
        >
          <Brick color={p.color} studs={p.studs} className="w-full" />
        </motion.div>
      ))}
    </div>
  )
}
