import { lazy, Suspense, useEffect, useRef } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { CartDrawer } from './components/CartDrawer'
import { FlyLayer } from './components/FlyLayer'
import { Toaster } from './components/Toaster'
import { useAuth } from './store/auth'
import { useLang } from './i18n'
import { useQueryClient } from '@tanstack/react-query'
import Home from './pages/Home'

const Catalog = lazy(() => import('./pages/Catalog'))
const SetPage = lazy(() => import('./pages/SetPage'))
const Themes = lazy(() => import('./pages/Themes'))
const Auth = lazy(() => import('./pages/Auth'))
const Checkout = lazy(() => import('./pages/Checkout'))
const Account = lazy(() => import('./pages/Account'))
const OrderPage = lazy(() => import('./pages/OrderPage'))
const Wishlist = lazy(() => import('./pages/Wishlist'))
const NotFound = lazy(() => import('./pages/NotFound'))

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = useAuth((s) => s.token)
  const location = useLocation()
  return token ? children : <Navigate to="/login" state={{ from: location.pathname }} replace />
}

export default function App() {
  const location = useLocation()
  const lang = useLang((s) => s.lang)

  const queryClient = useQueryClient()
  const firstLang = useRef(lang)

  useEffect(() => {
    document.documentElement.lang = lang
    // descriptions and API messages are localized on the server
    if (firstLang.current !== lang) queryClient.invalidateQueries()
    firstLang.current = lang
  }, [lang, queryClient])

  useEffect(() => {
    if (!location.pathname.startsWith('/sets/')) document.title = 'BrickHouse · LEGO set store'
  }, [location.pathname])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [location.pathname])

  return (
    <MotionConfig reducedMotion="user">
      <Navbar />
      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="min-h-screen"
        >
          <Suspense fallback={<div className="min-h-screen" />}>
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/catalog" element={<Catalog />} />
              <Route path="/themes" element={<Themes />} />
              <Route path="/sets/:slug" element={<SetPage />} />
              <Route path="/login" element={<Auth mode="login" />} />
              <Route path="/register" element={<Auth mode="register" />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/account" element={<RequireAuth><Account /></RequireAuth>} />
              <Route path="/orders/:number" element={<RequireAuth><OrderPage /></RequireAuth>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </motion.main>
      </AnimatePresence>
      <Footer />
      <CartDrawer />
      <FlyLayer />
      <Toaster />
    </MotionConfig>
  )
}
