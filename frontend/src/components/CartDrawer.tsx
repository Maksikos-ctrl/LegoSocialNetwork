import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ShoppingBag, Trash2, Truck, X } from 'lucide-react'
import { useCart } from '../store/cart'
import { useUi } from '../store/ui'
import { formatPrice } from '../lib/format'
import { PartSwatch } from './Mosaic'
import { SetImage } from './SetImage'
import { QuantityStepper } from './QuantityStepper'
import { useT } from '../i18n'

const FREE_SHIPPING = 99

export function CartDrawer() {
  const t = useT()
  const open = useUi((s) => s.cartOpen)
  const setOpen = useUi((s) => s.setCartOpen)
  const { items, setQuantity, remove } = useCart()
  const navigate = useNavigate()
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const progress = Math.min(1, subtotal / FREE_SHIPPING)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setOpen])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[70] bg-black/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.aside
            role="dialog"
            aria-label={t('cart.title')}
            className="fixed bottom-0 right-0 top-0 z-[71] flex w-full max-w-md flex-col bg-paper shadow-2xl sm:m-3 sm:rounded-[32px]"
            initial={{ x: '110%' }}
            animate={{ x: 0 }}
            exit={{ x: '110%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            <div className="flex items-center justify-between p-6 pb-4">
              <h2 className="font-display text-2xl font-bold">{t('cart.title')}</h2>
              <button onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full bg-black/5 hover:bg-black/10" aria-label={t('common.close')}>
                <X size={20} />
              </button>
            </div>

            {items.length > 0 && (
              <div className="mx-6 rounded-2xl bg-white p-4 ring-1 ring-black/5">
                <p className="flex items-center gap-2 text-sm">
                  <Truck size={16} />
                  {progress >= 1 ? (
                    <b>{t('cart.freeDelivery')}</b>
                  ) : (
                    <span>{t('cart.toFree', { amount: formatPrice(FREE_SHIPPING - subtotal) })}</span>
                  )}
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/5">
                  <motion.div className="h-full rounded-full bg-brick-green" initial={false} animate={{ width: `${progress * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <motion.div animate={{ rotate: [0, -10, 10, 0] }} transition={{ repeat: Infinity, duration: 2.5 }}>
                    <ShoppingBag size={56} className="text-black/20" />
                  </motion.div>
                  <p className="mt-4 font-display text-lg font-semibold">{t('cart.empty')}</p>
                  <p className="mt-1 text-sm text-black/60">{t('cart.emptyText')}</p>
                  <button className="btn-yellow mt-6" onClick={() => { setOpen(false); navigate('/catalog') }}>
                    {t('common.browseCatalog')}
                  </button>
                </div>
              ) : (
                <ul className="space-y-3">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.li
                        key={item.id}
                        layout
                        initial={{ opacity: 0, x: 40 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -80, height: 0, marginTop: 0, transition: { duration: 0.25 } }}
                        className="flex gap-4 rounded-3xl bg-white p-3 ring-1 ring-black/5"
                      >
                        <Link to={item.partId ? `/mocs/${item.slug}` : `/sets/${item.slug}`} onClick={() => setOpen(false)} className="size-24 shrink-0 rounded-2xl bg-[#f6f3ec] p-2">
                          {item.partId ? <PartSwatch color={item.colorHex ?? '#9ba19d'} className="h-full w-full" /> : <SetImage src={item.imageUrl} alt={item.name} className="h-full w-full" />}
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <Link to={item.partId ? `/mocs/${item.slug}` : `/sets/${item.slug}`} onClick={() => setOpen(false)} className="line-clamp-2 text-sm font-semibold leading-snug">
                              {item.name}
                              {item.partId && <span className="block text-xs font-normal text-black/60">{t('moc.partNo', { number: item.setNumber })}</span>}
                            </Link>
                            <button onClick={() => remove(item.id)} className="text-black/30 transition hover:text-brick-red" aria-label={t('common.remove')}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                          <div className="mt-auto flex items-center justify-between">
                            <QuantityStepper size="sm" value={item.quantity} max={item.partId ? item.stock : Math.min(item.stock, 20)} onChange={(q) => setQuantity(item.id, q)} />
                            <span className="font-display font-bold">{formatPrice(item.price * item.quantity)}</span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-black/5 p-6">
                <div className="mb-4 flex items-baseline justify-between">
                  <span className="text-black/60">{t('common.total')}</span>
                  <motion.span key={subtotal} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="font-display text-2xl font-bold">
                    {formatPrice(subtotal)}
                  </motion.span>
                </div>
                <button
                  className="btn-primary w-full py-4 text-base"
                  onClick={() => {
                    setOpen(false)
                    navigate('/checkout')
                  }}
                >
                  {t('cart.checkout')}
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
