import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { Heart, Menu, ShoppingBag, User, X } from 'lucide-react'
import clsx from 'clsx'
import { useCartCount } from '../store/cart'
import { useUi } from '../store/ui'
import { useAuth } from '../store/auth'
import { useWishlist } from '../store/wishlist'
import { Brick } from './Brick'
import { useT, type MessageKey } from '../i18n'
import { LanguageSwitcher } from './LanguageSwitcher'
import { SearchBox } from './SearchBox'
import { ThemeToggle } from './ThemeToggle'
import { NotificationBell } from './NotificationBell'

const links: { to: string; label: MessageKey; mobileOnly?: boolean; wide?: boolean }[] = [
  { to: '/catalog', label: 'nav.catalog' },
  { to: '/catalog?onSale=true', label: 'nav.deals', wide: true },
  { to: '/catalog?sort=newest', label: 'nav.new', mobileOnly: true },
  { to: '/themes', label: 'nav.themes', mobileOnly: true },
  { to: '/mocs', label: 'nav.mocs' },
  { to: '/market', label: 'nav.market' },
  { to: '/community', label: 'nav.community' },
  { to: '/gift', label: 'nav.gift' },
]

export function Navbar() {
  const t = useT()
  const count = useCartCount()
  const pulse = useUi((s) => s.cartPulse)
  const openCart = useUi((s) => s.setCartOpen)
  const user = useAuth((s) => s.user)
  const wishCount = useWishlist((s) => s.items.length)
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { scrollY } = useScroll()

  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0
    setScrolled(y > 12)
    setHidden(y > 400 && y > prev && !mobileOpen)
  })

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
  }, [mobileOpen])

  return (
    <>
      <motion.header
        animate={{ y: hidden ? -100 : 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="fixed inset-x-0 top-0 z-50 px-3 pt-3"
      >
        <div
          className={clsx(
            'mx-auto flex max-w-7xl items-center gap-4 rounded-full px-4 py-2.5 transition-all duration-300',
            scrolled ? 'bg-white/80 shadow-lg shadow-black/5 ring-1 ring-black/5 backdrop-blur-xl' : 'bg-transparent',
          )}
        >
          <Link to="/" className="group flex items-center gap-2" aria-label={t('nav.home')}>
            <motion.div whileHover={{ rotate: -12, scale: 1.1 }} className="w-9">
              <Brick studs={2} />
            </motion.div>
            <span className="font-display text-lg font-black tracking-tight">BrickHouse</span>
          </Link>

          <nav className="ml-2 hidden items-center gap-0.5 xl:flex">
            {links.filter((l) => !l.mobileOnly).map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={clsx(l.wide && 'hidden 2xl:block', 'relative whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-black/70 transition hover:text-ink 2xl:px-3.5')}
              >
                {t(l.label)}
              </NavLink>
            ))}
          </nav>

          <SearchBox className="ml-auto hidden w-full max-w-xs md:block" />

          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <div className="hidden sm:block"><LanguageSwitcher /></div>
            <div className="hidden sm:block"><ThemeToggle /></div>
            <NotificationBell />
            <IconLink to="/wishlist" label={t('nav.wishlist')} badge={wishCount} className="hidden sm:grid">
              <Heart size={20} />
            </IconLink>
            <IconLink to={user ? '/account' : '/login'} label={user ? t('nav.account') : t('nav.signIn')}>
              <User size={20} />
            </IconLink>
            <motion.button
              id="cart-target"
              key={pulse}
              animate={pulse ? { scale: [1, 1.3, 0.9, 1.05, 1] } : undefined}
              transition={{ duration: 0.5 }}
              onClick={() => openCart(true)}
              className="relative flex items-center gap-2 rounded-full bg-ink py-2.5 pl-4 pr-5 text-sm font-semibold text-white"
              aria-label={t('nav.openCart')}
            >
              <ShoppingBag size={18} />
              <span className="tabular-nums">{count}</span>
            </motion.button>
            <button className="grid size-10 place-items-center rounded-full xl:hidden" onClick={() => setMobileOpen(true)} aria-label={t('nav.menu')}>
              <Menu size={22} />
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="fixed inset-0 z-[60] flex flex-col bg-brick-yellow p-6 xl:hidden"
            initial={{ clipPath: 'circle(0% at 95% 4%)' }}
            animate={{ clipPath: 'circle(150% at 95% 4%)' }}
            exit={{ clipPath: 'circle(0% at 95% 4%)' }}
            transition={{ duration: 0.5, ease: [0.65, 0, 0.35, 1] }}
          >
            <button className="ml-auto grid size-12 place-items-center rounded-full bg-ink text-white" onClick={() => setMobileOpen(false)} aria-label={t('nav.closeMenu')}>
              <X />
            </button>
            <SearchBox className="mt-6" inputClassName="bg-white/70 py-3.5 text-base" onDone={() => setMobileOpen(false)} />
            <nav className="mt-8 flex min-h-0 flex-col gap-1.5 overflow-y-auto">
              {[...links.map((l) => ({ to: l.to, label: t(l.label) })), { to: '/wishlist', label: t('nav.wishlist') }, ...(user ? [{ to: '/messages', label: t('chat.title') }] : []), ...(user?.role === 'ADMIN' ? [{ to: '/admin', label: t('admin.title') }] : []), { to: user ? '/account' : '/login', label: user ? t('nav.account') : t('nav.signIn') }].map((l, i) => (
                <motion.div key={l.to} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.05 }}>
                  <Link to={l.to} onClick={() => setMobileOpen(false)} className="font-display text-3xl font-black sm:text-4xl">
                    {l.label}
                  </Link>
                </motion.div>
              ))}
            </nav>
            <div className="mt-auto flex items-end justify-between gap-4 pt-8"><LanguageSwitcher variant="list" /><ThemeToggle /></div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

function IconLink({ to, label, badge, className = 'grid', children }: { to: string; label: string; badge?: number; className?: string; children: React.ReactNode }) {
  return (
    <Link to={to} className={clsx(className, 'relative size-10 place-items-center rounded-full transition hover:bg-black/5')} aria-label={label} title={label}>
      {children}
      <AnimatePresence>
        {badge ? (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            className="absolute right-0.5 top-0.5 grid size-4 place-items-center rounded-full bg-brick-red text-[10px] font-bold text-white"
          >
            {badge}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </Link>
  )
}
