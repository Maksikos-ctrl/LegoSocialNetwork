import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useWishlist } from '../store/wishlist'
import { SetCard } from '../components/SetCard'
import { Empty } from '../components/Empty'
import { useT } from '../i18n'

export default function Wishlist() {
  const t = useT()
  const items = useWishlist((s) => s.items)
  return (
    <div className="mx-auto max-w-7xl px-6 pt-32">
      <h1 className="font-display text-5xl font-black tracking-tight">{t('wishlist.title')}</h1>
      {items.length === 0 ? (
        <Empty title={t('wishlist.emptyTitle')} text={t('wishlist.emptyText')} action={<Link to="/catalog" className="btn-yellow">{t('common.browseCatalog')}</Link>} />
      ) : (
        <motion.div layout className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <AnimatePresence>
            {items.map((s, i) => (
              <motion.div key={s.id} layout exit={{ opacity: 0, scale: 0.8 }}>
                <SetCard set={s} index={i} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  )
}
