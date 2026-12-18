import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { LoaderCircle } from 'lucide-react'
import clsx from 'clsx'
import { api, ApiError } from '../lib/api'
import type { AuthResponse } from '../lib/types'
import { useAuth } from '../store/auth'
import { useUi } from '../store/ui'
import { Brick } from '../components/Brick'
import { useT } from '../i18n'
import { Seo } from '../components/Seo'

export default function Auth({ mode }: { mode: 'login' | 'register' }) {
  const t = useT()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/account'
  const login = useAuth((s) => s.login)
  const toast = useUi((s) => s.toast)
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const mutation = useMutation({
    mutationFn: () =>
      api<AuthResponse>(mode === 'login' ? '/auth/login' : '/auth/register', {
        method: 'POST',
        body: mode === 'login' ? { email: form.email, password: form.password } : form,
      }),
    onSuccess: (res) => {
      login(res.token, res.user)
      toast(mode === 'login' ? t('auth.welcomeBack', { name: res.user.firstName }) : t('auth.welcome', { name: res.user.firstName }))
      navigate(from, { replace: true })
    },
    onError: (e) => {
      if (e instanceof ApiError) {
        setErrors({ ...e.fields, form: e.message })
      }
    },
  })

  const field = (name: keyof typeof form, label: string, type = 'text', autoComplete?: string) => (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input
        className={clsx('input', errors[name] && 'border-brick-red')}
        type={type}
        autoComplete={autoComplete}
        value={form[name]}
        onChange={(e) => { setForm({ ...form, [name]: e.target.value }); setErrors({}) }}
        required={name !== 'lastName'}
      />
      {errors[name] && <span className="mt-1 block text-xs text-brick-red">{errors[name]}</span>}
    </label>
  )

  return (
    <div className="mx-auto grid min-h-[80vh] max-w-6xl items-center gap-10 px-6 pt-28 lg:grid-cols-2">
      <Seo title={mode === 'login' ? t('nav.signIn') : t('seo.register')} noindex />
      <div className="relative hidden h-[520px] overflow-hidden rounded-[40px] bg-brick-blue lg:block">
        <div className="studs absolute inset-0 opacity-50 invert" />
        {Array.from({ length: 9 }, (_, i) => (
          <motion.div
            key={i}
            className="absolute"
            style={{ left: `${10 + (i % 3) * 28}%`, width: 70 + (i % 3) * 20 }}
            initial={{ y: -200, rotate: 0 }}
            animate={{ y: 360 - Math.floor(i / 3) * 70, rotate: (i % 2 ? 1 : -1) * (i * 3) }}
            transition={{ type: 'spring', bounce: 0.45, delay: 0.1 + i * 0.12, duration: 1.2 }}
          >
            <Brick color={['#ffd500', '#e3000b', '#ffffff', '#00852b'][i % 4]} studs={1 + (i % 3)} className="w-full drop-shadow-2xl" />
          </motion.div>
        ))}
        <div className="absolute left-10 top-10 max-w-xs text-white">
          <h2 className="font-display text-4xl font-black leading-tight">
            {mode === 'login' ? t('auth.loginTitle') : t('auth.registerTitle')}
          </h2>
          <p className="mt-3 text-white/75">{t('auth.text')}</p>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-md">
        <div className="mb-8 flex rounded-full bg-black/5 p-1">
          {(['login', 'register'] as const).map((m) => (
            <Link key={m} to={m === 'login' ? '/login' : '/register'} state={location.state} className="relative flex-1 rounded-full py-2.5 text-center text-sm font-semibold">
              {mode === m && <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-full bg-white shadow" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />}
              <span className="relative">{m === 'login' ? t('auth.signIn') : t('auth.signUp')}</span>
            </Link>
          ))}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate() }} className="space-y-4">
          <AnimatePresence initial={false}>
            {mode === 'register' && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="grid grid-cols-2 gap-3 overflow-hidden">
                {field('firstName', t('auth.firstName'), 'text', 'given-name')}
                {field('lastName', t('auth.lastName'), 'text', 'family-name')}
              </motion.div>
            )}
          </AnimatePresence>
          {field('email', t('auth.email'), 'email', 'email')}
          {field('password', t('auth.password'), 'password', mode === 'login' ? 'current-password' : 'new-password')}
          <AnimatePresence>
            {errors.form && (
              <motion.p initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: [0, -8, 8, -4, 0] }} exit={{ opacity: 0 }} className="rounded-2xl bg-brick-red/10 px-4 py-3 text-sm font-medium text-brick-red">
                {errors.form}
              </motion.p>
            )}
          </AnimatePresence>
          <button className="btn-primary w-full py-4 text-base" disabled={mutation.isPending}>
            {mutation.isPending && <LoaderCircle size={18} className="animate-spin" />}
            {mode === 'login' ? t('auth.signIn') : t('auth.create')}
          </button>
        </form>
      </motion.div>
    </div>
  )
}
