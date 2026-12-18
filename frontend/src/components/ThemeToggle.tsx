import { AnimatePresence, motion } from 'motion/react'
import { Monitor, Moon, Sun } from 'lucide-react'
import { resolveDark, useThemeMode, type ThemeMode } from '../store/theme'
import { useT, type MessageKey } from '../i18n'

const ICONS = { light: Sun, dark: Moon, system: Monitor }
const LABELS: Record<ThemeMode, MessageKey> = { light: 'theme.light', dark: 'theme.dark', system: 'theme.system' }

/** Flips between light and dark. Until the first click the site follows the system setting. */
export function ThemeToggle() {
  const t = useT()
  const mode = useThemeMode((s) => s.mode)
  const setMode = useThemeMode((s) => s.setMode)
  const Icon = ICONS[mode]
  const next: ThemeMode = resolveDark(mode) ? 'light' : 'dark'
  return (
    <button
      type="button"
      onClick={() => setMode(next)}
      className="relative grid size-10 place-items-center overflow-hidden rounded-full transition hover:bg-black/5"
      aria-label={`${t('theme.label')}: ${t(LABELS[mode])}`}
      title={`${t('theme.label')}: ${t(LABELS[mode])}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={mode}
          initial={{ y: 18, rotate: -90, opacity: 0 }}
          animate={{ y: 0, rotate: 0, opacity: 1 }}
          exit={{ y: -18, rotate: 90, opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <Icon size={19} />
        </motion.span>
      </AnimatePresence>
    </button>
  )
}
