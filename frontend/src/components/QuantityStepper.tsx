import { Minus, Plus } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useT } from '../i18n'

type Props = { value: number; max: number; onChange: (v: number) => void; size?: 'sm' | 'md' }

export function QuantityStepper({ value, max, onChange, size = 'md' }: Props) {
  const t = useT()
  const btn = size === 'sm' ? 'size-8' : 'size-11'
  return (
    <div className="inline-flex items-center rounded-full bg-black/5 p-1">
      <button type="button" className={`${btn} grid place-items-center rounded-full transition hover:bg-white disabled:opacity-30`} disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label={t('common.decrease')}>
        <Minus size={16} />
      </button>
      <span className="relative w-8 overflow-hidden text-center font-semibold tabular-nums">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={value} className="inline-block" initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }}>
            {value}
          </motion.span>
        </AnimatePresence>
      </span>
      <button type="button" className={`${btn} grid place-items-center rounded-full transition hover:bg-white disabled:opacity-30`} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={t('common.increase')}>
        <Plus size={16} />
      </button>
    </div>
  )
}
