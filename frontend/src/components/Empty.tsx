import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { Brick } from './Brick'

export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center py-20 text-center">
      <div className="relative mb-6 h-28 w-40">
        <motion.div className="absolute bottom-0 left-2 w-24" initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.5 }}>
          <Brick color="#0057a8" studs={3} className="w-full" />
        </motion.div>
        <motion.div className="absolute bottom-[38px] left-10 w-16" initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.5, delay: 0.2 }}>
          <Brick color="#ffd500" studs={2} className="w-full" />
        </motion.div>
        <motion.div className="absolute bottom-[76px] left-14 w-8" initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.5, delay: 0.4 }}>
          <Brick color="#e3000b" studs={1} className="w-full" />
        </motion.div>
      </div>
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      {text && <p className="mt-2 max-w-md text-black/60">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
