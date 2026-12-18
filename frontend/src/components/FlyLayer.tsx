import { AnimatePresence, motion } from 'motion/react'
import { useUi } from '../store/ui'
import { Brick } from './Brick'

/** Renders product thumbnails flying from the card to the cart icon. */
export function FlyLayer() {
  const flyers = useUi((s) => s.flyers)
  const land = useUi((s) => s.land)
  const target = typeof document !== 'undefined' ? document.getElementById('cart-target')?.getBoundingClientRect() : undefined

  return (
    <div className="pointer-events-none fixed inset-0 z-[90]">
      <AnimatePresence>
        {flyers.map((f) => {
          const size = Math.min(f.from.width, f.from.height, 160)
          const startX = f.from.left + f.from.width / 2 - size / 2
          const startY = f.from.top + f.from.height / 2 - size / 2
          const endX = target ? target.left + target.width / 2 - size / 2 : window.innerWidth - 80
          const endY = target ? target.top + target.height / 2 - size / 2 : 20
          return (
            <motion.div
              key={f.id}
              className="absolute left-0 top-0 grid place-items-center rounded-3xl bg-white p-2 shadow-2xl"
              style={{ width: size, height: size }}
              initial={{ x: startX, y: startY, scale: 1, opacity: 1, rotate: 0 }}
              animate={{
                x: [startX, (startX + endX) / 2, endX],
                y: [startY, Math.min(startY, endY) - 120, endY],
                scale: [1, 0.7, 0.12],
                rotate: [0, -12, 20],
                opacity: [1, 1, 0.6],
              }}
              transition={{ duration: 0.85, ease: [0.5, 0, 0.3, 1] }}
              onAnimationComplete={() => land(f.id)}
            >
              {f.src ? <img src={f.src} alt="" className="max-h-full max-w-full object-contain" /> : <Brick studs={2} className="w-3/4" />}
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
