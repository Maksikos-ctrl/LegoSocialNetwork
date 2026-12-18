import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useWishlist } from '../store/wishlist'
import { SetCard } from '../components/SetCard'
import { Empty } from '../components/Empty'

export default function Wishlist() {
  const items = useWishlist((s) => s.items)
  return (
    <div className="mx-auto max-w-7xl px-6 pt-32">
      <h1 className="font-display text-5xl font-black tracking-tight">Избранное</h1>
      {items.length === 0 ? (
        <Empty title="Здесь пока пусто" text="Нажмите на сердечко у набора, чтобы сохранить его на потом." action={<Link to="/catalog" className="btn-yellow">В каталог</Link>} />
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
