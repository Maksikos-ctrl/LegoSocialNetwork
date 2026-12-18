import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { Check, CreditCard, LoaderCircle, Lock, MapPin, Sparkles, Store, Tag, Truck, Zap } from 'lucide-react'
import clsx from 'clsx'
import { api, ApiError } from '../lib/api'
import type { Address, CheckoutResult, Quote } from '../lib/types'
import { useShopConfig } from '../lib/queries'
import { useRefreshMe } from '../lib/useMe'
import { formatNumber, formatPrice } from '../lib/format'
import { cartLines, useCart } from '../store/cart'
import { PartSwatch } from '../components/Mosaic'
import { useAuth } from '../store/auth'
import { useUi } from '../store/ui'
import { SetImage } from '../components/SetImage'
import { useT, type MessageKey } from '../i18n'
import { Seo } from '../components/Seo'

const STEPS = ['checkout.stepDelivery', 'checkout.stepPayment', 'checkout.stepDone'] as const

const DELIVERY: { id: string; label: MessageKey; note: MessageKey; icon: typeof Truck }[] = [
  { id: 'courier', label: 'checkout.courier', note: 'checkout.courierNote', icon: Truck },
  { id: 'express', label: 'checkout.express', note: 'checkout.expressNote', icon: Zap },
  { id: 'pickup', label: 'checkout.pickup', note: 'checkout.pickupNote', icon: Store },
]

export default function Checkout() {
  const t = useT()
  const { items, promoCode, setPromo, clear } = useCart()
  const user = useAuth((s) => s.user)
  const toast = useUi((s) => s.toast)
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [step, setStep] = useState(0)
  const placed = useRef(false)
  const [promoInput, setPromoInput] = useState(promoCode)
  const [addr, setAddr] = useState({
    fullName: user ? `${user.firstName} ${user.lastName ?? ''}`.trim() : '',
    phone: '', country: t('checkout.defaultCountry'), city: '', street: '', postalCode: '', deliveryMethod: 'courier',
  })
  const [card, setCard] = useState({ number: '', name: '', expiry: '', cvc: '' })
  const [flipped, setFlipped] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [usePoints, setUsePoints] = useState(false)
  const [saveAddress, setSaveAddress] = useState(true)
  const [addressId, setAddressId] = useState<number | null>(null)
  const config = useShopConfig().data
  const stripe = config?.stripeEnabled ?? false
  const refreshMe = useRefreshMe()

  const addresses = useQuery({ queryKey: ['addresses'], queryFn: () => api<Address[]>('/me/addresses'), enabled: !!user })
  const pickAddress = (a: Address) => {
    setAddressId(a.id)
    setAddr((cur) => ({ ...cur, fullName: a.fullName, phone: a.phone, country: a.country, city: a.city, street: a.street, postalCode: a.postalCode }))
  }
  // prefill the default saved address once
  const prefilled = useRef(false)
  useEffect(() => {
    const list = addresses.data
    if (prefilled.current || !list) return
    prefilled.current = true
    if (list.length) {
      pickAddress(list.find((a) => a.preferred) ?? list[0])
      setSaveAddress(false)
    }
  }, [addresses.data])

  const lines = cartLines(items)
  const quote = useQuery({
    queryKey: ['quote', lines, promoCode, addr.deliveryMethod, usePoints, user?.id],
    queryFn: () => api<Quote>('/cart/quote', { method: 'POST', body: { items: lines, promoCode, deliveryMethod: addr.deliveryMethod, usePoints } }),
    enabled: items.length > 0,
    placeholderData: (prev) => prev,
  })

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step])

  const order = useMutation({
    mutationFn: () =>
      api<CheckoutResult>('/orders', {
        method: 'POST',
        body: { items: lines, promoCode: promoCode || null, ...addr, cardNumber: stripe ? null : card.number, usePoints, saveAddress: saveAddress && !addressId },
      }),
    onSuccess: ({ order: o, paymentUrl }) => {
      placed.current = true
      clear()
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: ['sets'] })
      qc.invalidateQueries({ queryKey: ['addresses'] })
      qc.invalidateQueries({ queryKey: ['collection'] })
      refreshMe()
      if (paymentUrl) {
        window.location.href = paymentUrl
        return
      }
      navigate(`/orders/${o.number}?new=1`, { replace: true })
    },
    onError: (e) => {
      if (e instanceof ApiError) {
        setFieldErrors(e.fields)
        toast(e.message, 'error')
        if (Object.keys(e.fields).some((f) => f in addr)) setStep(0)
      }
    },
  })

  if (!user) return <Navigate to="/login" state={{ from: '/checkout' }} replace />
  if (items.length === 0) return placed.current ? null : <Navigate to="/catalog" replace />

  const q = quote.data
  const shippingExtra = addr.deliveryMethod === 'express' ? t('checkout.expressDelivery') : null

  const applyPromo = () => {
    setPromo(promoInput.trim().toUpperCase())
  }

  const input = (key: keyof typeof addr, label: string, cls = '') => (
    <label className={clsx('block', cls)}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input className={clsx('input', fieldErrors[key] && 'border-brick-red')} value={addr[key]} onChange={(e) => { setAddressId(null); setAddr({ ...addr, [key]: e.target.value }) }} required />
      {fieldErrors[key] && <span className="mt-1 block text-xs text-brick-red">{fieldErrors[key]}</span>}
    </label>
  )

  return (
    <div className="mx-auto max-w-7xl px-6 pt-32">
      <Seo title={t('seo.checkout')} noindex />
      <h1 className="font-display text-4xl font-black sm:text-5xl">{t('checkout.title')}</h1>

      <ol className="mt-8 flex max-w-lg items-center">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-3 last:flex-none">
            <motion.span
              animate={{ scale: i === step ? 1.1 : 1 }}
              className={clsx('grid size-9 place-items-center rounded-full text-sm font-bold transition-colors', i <= step ? 'bg-ink text-white' : 'bg-black/10 text-ink')}
            >
              {i < step ? <Check size={16} strokeWidth={3} /> : i + 1}
            </motion.span>
            <span className="text-sm font-semibold">{t(s)}</span>
            {i < STEPS.length - 1 && (
              <span className="mx-3 h-0.5 flex-1 overflow-hidden rounded bg-black/10">
                <motion.span className="block h-full bg-ink" animate={{ width: i < step ? '100%' : '0%' }} />
              </span>
            )}
          </li>
        ))}
      </ol>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_400px]">
        <div className="relative">
          <AnimatePresence mode="wait">
            {step === 0 ? (
              <motion.form
                key="address"
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                onSubmit={(e) => { e.preventDefault(); setStep(1) }}
                className="space-y-6 rounded-[32px] bg-white p-6 ring-1 ring-black/5 sm:p-8"
              >
                <h2 className="font-display text-xl font-bold">{t('checkout.address')}</h2>
                {!!addresses.data?.length && (
                  <div className="flex flex-wrap gap-2">
                    {addresses.data.map((a) => (
                      <button type="button" key={a.id} onClick={() => pickAddress(a)} className={clsx('chip py-2 text-sm ring-1 transition', addressId === a.id ? 'bg-ink text-white ring-ink' : 'bg-white ring-black/10 hover:ring-black/30')}>
                        <MapPin size={14} /> {a.label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  {input('fullName', t('checkout.fullName'))}
                  {input('phone', t('checkout.phone'))}
                  {input('country', t('checkout.country'))}
                  {input('city', t('checkout.city'))}
                  {input('street', t('checkout.street'), 'sm:col-span-2')}
                  {input('postalCode', t('checkout.postal'))}
                </div>
                {!addressId && (
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="size-4 accent-ink" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
                    {t('checkout.saveAddress')}
                  </label>
                )}
                <h2 className="pt-2 font-display text-xl font-bold">{t('checkout.method')}</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  {DELIVERY.map((d) => {
                    const active = addr.deliveryMethod === d.id
                    return (
                      <button
                        type="button"
                        key={d.id}
                        onClick={() => setAddr({ ...addr, deliveryMethod: d.id })}
                        className={clsx('relative rounded-3xl p-4 text-left ring-2 transition', active ? 'ring-ink' : 'ring-black/5 hover:ring-black/20')}
                      >
                        {active && <motion.span layoutId="delivery" className="absolute inset-0 rounded-3xl bg-brick-yellow/30" />}
                        <d.icon size={20} className="relative" />
                        <p className="relative mt-3 font-semibold">{t(d.label)}</p>
                        <p className="relative text-sm text-black/60">{t(d.note)}</p>
                      </button>
                    )
                  })}
                </div>
                <button className="btn-primary w-full py-4 text-base sm:w-auto sm:px-10">{t('checkout.toPayment')}</button>
              </motion.form>
            ) : (
              <motion.form
                key="payment"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 30 }}
                onSubmit={(e) => { e.preventDefault(); order.mutate() }}
                className="space-y-6 rounded-[32px] bg-white p-6 ring-1 ring-black/5 sm:p-8"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold">{t('checkout.payByCard')}</h2>
                  <button type="button" className="text-sm font-medium text-black/60 hover:text-ink" onClick={() => setStep(0)}>{t('checkout.back')}</button>
                </div>
                {stripe ? (
                  <div className="space-y-4">
                    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#635bff] to-brick-blue p-6 text-snow">
                      <div className="studs absolute inset-0 opacity-20 invert" />
                      <Lock size={22} className="relative" />
                      <p className="relative mt-3 font-display text-lg font-bold">{t('checkout.stripeTitle')}</p>
                      <p className="relative mt-1 text-sm opacity-80">{t('checkout.stripeText')}</p>
                    </div>
                    <button className="btn-yellow w-full py-4 text-base" disabled={order.isPending}>
                      {order.isPending ? <LoaderCircle size={18} className="animate-spin" /> : <Lock size={18} />}
                      {t('checkout.toStripe', { amount: q ? formatPrice(q.total) : '' })}
                    </button>
                  </div>
                ) : (<>

                <div className="mx-auto w-full max-w-sm [perspective:1200px]">
                  <motion.div
                    animate={{ rotateY: flipped ? 180 : 0 }}
                    transition={{ type: 'spring', stiffness: 120, damping: 16 }}
                    className="relative aspect-[1.6] w-full [transform-style:preserve-3d]"
                  >
                    <div className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-ink via-[#2b2520] to-brick-blue p-6 text-white shadow-2xl [backface-visibility:hidden]">
                      <div className="studs absolute inset-0 opacity-20 invert" />
                      <div className="relative flex justify-between">
                        <div className="h-8 w-11 rounded-md bg-gradient-to-br from-amber-200 to-amber-500" />
                        <span className="font-display font-black">BrickPay</span>
                      </div>
                      <p className="relative font-mono text-xl tracking-[0.15em]">{formatCard(card.number) || '•••• •••• •••• ••••'}</p>
                      <div className="relative flex justify-between text-sm uppercase">
                        <span>{card.name || t('checkout.nameOnCard')}</span>
                        <span>{card.expiry || t('checkout.mmyy')}</span>
                      </div>
                    </div>
                    <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-[#2b2520] to-ink shadow-2xl [backface-visibility:hidden] [transform:rotateY(180deg)]">
                      <div className="mt-8 h-10 bg-black" />
                      <div className="mx-6 mt-6 flex h-10 items-center justify-end rounded bg-white px-3 font-mono text-ink">{card.cvc || '•••'}</div>
                    </div>
                  </motion.div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-sm font-medium">{t('checkout.cardNumber')}</span>
                    <div className="relative">
                      <CreditCard size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-black/30" />
                      <input className={clsx('input pl-11 font-mono', fieldErrors.cardNumber && 'border-brick-red')} inputMode="numeric" placeholder="4242 4242 4242 4242" value={formatCard(card.number)} onChange={(e) => setCard({ ...card, number: e.target.value.replace(/\D/g, '').slice(0, 19) })} required minLength={14} />
                    </div>
                    {fieldErrors.cardNumber && <span className="mt-1 block text-xs text-brick-red">{fieldErrors.cardNumber}</span>}
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-sm font-medium">{t('checkout.nameOnCard')}</span>
                    <input className="input uppercase" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} required />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium">{t('checkout.expiry')}</span>
                    <input className="input font-mono" placeholder={t('checkout.mmyy')} value={card.expiry} onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })} required minLength={5} />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium">CVC</span>
                    <input className="input font-mono" inputMode="numeric" value={card.cvc} onFocus={() => setFlipped(true)} onBlur={() => setFlipped(false)} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })} required minLength={3} />
                  </label>
                </div>
                <p className="rounded-2xl bg-black/5 px-4 py-3 text-xs text-black/60">
                  {t('checkout.demo')}
                </p>
                <button className="btn-yellow w-full py-4 text-base" disabled={order.isPending}>
                  {order.isPending ? <LoaderCircle size={18} className="animate-spin" /> : null}
                  {t('checkout.pay', { amount: q ? formatPrice(q.total) : '' })}
                </button>
                </>)}
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-[32px] bg-white p-6 ring-1 ring-black/5">
            <h2 className="font-display text-lg font-bold">{t('checkout.yourOrder')}</h2>
            <ul className="mt-4 space-y-3">
              {items.map((i) => (
                <li key={i.id} className="flex items-center gap-3">
                  <div className="relative size-16 shrink-0 rounded-2xl bg-[#f6f3ec] p-1.5">
                    {i.partId ? <PartSwatch color={i.colorHex ?? '#9ba19d'} className="h-full w-full" /> : <SetImage src={i.imageUrl} alt={i.name} className="h-full w-full" />}
                    <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ink text-[10px] font-bold text-white">{i.quantity}</span>
                  </div>
                  <span className="flex-1 text-sm font-medium leading-snug">{i.name}</span>
                  <span className="text-sm font-semibold">{formatPrice(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex gap-2">
              <label className="relative flex-1">
                <Tag size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-black/30" />
                <input className="input py-2.5 pl-10 uppercase" placeholder={t('checkout.promo')} value={promoInput} onChange={(e) => setPromoInput(e.target.value)} />
              </label>
              <button type="button" className="btn-ghost px-4 py-2.5" onClick={applyPromo}>{t('checkout.apply')}</button>
            </div>
            {promoCode && q && !q.promoCode && <p className="mt-2 text-xs text-brick-red">{t('checkout.promoNotFound')}</p>}
            {q?.promoCode && <p className="mt-2 text-xs font-medium text-brick-green">{t('checkout.promoApplied', { code: q.promoCode, percent: q.promoPercent ?? 0 })}</p>}

            {q && q.pointsBalance > 0 && (
              <button type="button" onClick={() => setUsePoints((v) => !v)} aria-pressed={usePoints} className={clsx('mt-4 flex w-full items-center gap-3 rounded-2xl p-3 text-left text-sm ring-1 transition', usePoints ? 'bg-brick-yellow/30 ring-brick-yellow' : 'ring-black/10 hover:ring-black/25')}>
                <Sparkles size={18} className="shrink-0 text-amber-500" />
                <span className="flex-1">
                  <b className="block">{t('checkout.usePoints', { count: formatNumber(q.pointsBalance) })}</b>
                  <span className="text-black/60">{usePoints && q.pointsUsed > 0 ? t('checkout.pointsSaving', { amount: formatPrice(q.pointsDiscount) }) : t('checkout.pointsHint')}</span>
                </span>
                <span className={clsx('inline-block h-6 w-10 shrink-0 rounded-full p-0.5 transition', usePoints ? 'bg-ink' : 'bg-black/15')}>
                  <motion.span layout className={clsx('block size-5 rounded-full bg-white shadow', usePoints && 'ml-auto')} />
                </span>
              </button>
            )}
            {q && (
              <dl className="mt-6 space-y-2 border-t border-black/5 pt-4 text-sm">
                <Row label={t('common.items')} value={formatPrice(q.subtotal)} />
                <AnimatePresence>{q.discount > 0 && <Row label={t('common.discount')} value={`−${formatPrice(q.discount)}`} accent />}</AnimatePresence>
                <AnimatePresence>{q.pointsUsed > 0 && <Row key="points" label={t('points.used', { count: q.pointsUsed })} value={`−${formatPrice(q.pointsDiscount)}`} accent />}</AnimatePresence>
                <Row label={shippingExtra ?? t('common.delivery')} value={q.shipping === 0 ? t('common.free') : formatPrice(q.shipping)} />
                <div className="flex items-baseline justify-between pt-3">
                  <dt className="font-semibold">{t('common.total')}</dt>
                  <motion.dd key={q.total} initial={{ scale: 1.2, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} className="font-display text-2xl font-black">
                    {formatPrice(q.total)}
                  </motion.dd>
                </div>
                {q.pointsToEarn > 0 && (
                  <p className="flex items-center gap-1.5 pt-1 text-xs text-black/60"><Sparkles size={13} className="text-amber-500" /> {t('checkout.pointsToEarn', { count: q.pointsToEarn })}</p>
                )}
              </dl>
            )}
            {q?.items.some((l) => l.quantity < (items.find((i) => i.id === (l.partId ? -l.partId : l.setId))?.quantity ?? 0)) && (
              <p className="mt-3 rounded-2xl bg-amber-100 px-3 py-2 text-xs text-amber-800">{t('checkout.lowStock')} <Link to="/catalog" className="underline">{t('checkout.updateCart')}</Link>.</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <motion.div layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className={clsx('flex justify-between', accent && 'text-brick-green')}>
      <dt className="text-black/60">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </motion.div>
  )
}

const formatCard = (v: string) => v.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim()
const formatExpiry = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}
