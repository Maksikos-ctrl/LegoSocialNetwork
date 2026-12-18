import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Scale, X } from 'lucide-react'
import { useCompare, MAX_COMPARE } from '../store/compare'
import { SetImage } from './SetImage'
import { useT } from '../i18n'

export function useCompareBarVisible() {
  const count = useCompare((s) => s.items.length)
  const { pathname } = useLocation()
  return count > 0 && pathname !== '/compare' && pathname !== '/checkout'
}

/** Floating tray that appears once a set is picked for comparison. */
export function CompareBar() {
  const t = useT()
  const items = useCompare((s) => s.items)
  const remove = useCompare((s) => s.remove)
  const clear = useCompare((s) => s.clear)
  const show = useCompareBarVisible()

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"
        >
          <div className="flex items-center gap-3 rounded-full bg-ink py-2 pl-3 pr-2 text-white shadow-2xl shadow-black/30">
            <Scale size={18} className="ml-1 hidden sm:block" />
            <div className="flex gap-2">
              {Array.from({ length: MAX_COMPARE }).map((_, i) => {
                const s = items[i]
                return (
                  <motion.div layout key={s?.id ?? `empty-${i}`} className="relative size-11 rounded-2xl bg-white/10 p-1">
                    {s ? (
                      <>
                        <SetImage src={s.imageUrl} alt={s.name} color={s.theme.color} className="h-full w-full" />
                        <button onClick={() => remove(s.id)} className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-brick-red text-snow" aria-label={t('compare.remove', { name: s.name })}>
                          <X size={11} strokeWidth={3} />
                        </button>
                      </>
                    ) : (
                      <span className="grid h-full place-items-center text-xs text-white/40">{i + 1}</span>
                    )}
                  </motion.div>
                )
              })}
            </div>
            <Link to="/compare" className="rounded-full bg-brick-yellow px-4 py-2.5 text-sm font-bold text-coal transition hover:scale-[1.03]">
              {t('compare.cta', { count: items.length })}
            </Link>
            <button onClick={clear} className="grid size-9 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white" aria-label={t('compare.clear')}>
              <X size={16} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
