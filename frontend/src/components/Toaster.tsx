import { AnimatePresence, motion } from 'motion/react'
import { CircleAlert, Check } from 'lucide-react'
import { useUi } from '../store/ui'
import { useCompareBarVisible } from './CompareBar'

export function Toaster() {
  const toasts = useUi((s) => s.toasts)
  const dismiss = useUi((s) => s.dismiss)
  const lifted = useCompareBarVisible()
  return (
    <div className={`pointer-events-none fixed inset-x-0 z-[100] flex flex-col items-center gap-2 px-4 transition-[bottom] duration-300 ${lifted ? 'bottom-24' : 'bottom-6'}`} aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.button
            key={t.id}
            layout
            onClick={() => dismiss(t.id)}
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9, transition: { duration: 0.2 } }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="pointer-events-auto flex items-center gap-3 rounded-full bg-ink py-3 pl-3 pr-5 text-sm font-medium text-white shadow-2xl"
          >
            <span className={`grid size-7 place-items-center rounded-full ${t.tone === 'error' ? 'bg-brick-red' : 'bg-brick-yellow text-ink'}`}>
              {t.tone === 'error' ? <CircleAlert size={16} /> : <Check size={16} strokeWidth={3} />}
            </span>
            {t.title}
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  )
}
