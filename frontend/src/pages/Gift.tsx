import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { Gift as GiftIcon, LoaderCircle, Sparkles, Wand2 } from 'lucide-react'
import clsx from 'clsx'
import { api, ApiError } from '../lib/api'
import type { GiftAnswer } from '../lib/types'
import { formatPrice } from '../lib/format'
import { useUi } from '../store/ui'
import { useT, type MessageKey } from '../i18n'
import { SetCard } from '../components/SetCard'
import { Seo } from '../components/Seo'

const IDEAS: MessageKey[] = ['gift.idea.space', 'gift.idea.cars', 'gift.idea.magic', 'gift.idea.flowers', 'gift.idea.heroes', 'gift.idea.animals']
const BUDGETS = [30, 60, 100, 200, 500]

export default function Gift() {
  const t = useT()
  const toast = useUi((s) => s.toast)
  const [age, setAge] = useState(9)
  const [budget, setBudget] = useState(100)
  const [interests, setInterests] = useState('')
  const [occasion, setOccasion] = useState('')
  const status = useQuery({ queryKey: ['ai-status'], queryFn: () => api<{ ai: boolean }>('/ai/status'), staleTime: Infinity })
  const ask = useMutation({
    mutationFn: () => api<GiftAnswer>('/ai/gift', { method: 'POST', body: { age, budget, interests: interests.trim() || null, occasion: occasion.trim() || null } }),
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })

  return (
    <div className="mx-auto max-w-7xl px-6 pt-32">
      <Seo title={t('gift.title')} description={t('gift.text')} path="/gift" />
      <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <span className="chip bg-brick-yellow/40 text-ink"><Sparkles size={14} /> {status.data?.ai ? t('gift.poweredAi') : t('gift.poweredLocal')}</span>
          <h1 className="mt-4 font-display text-4xl font-black leading-tight sm:text-6xl">{t('gift.title')}</h1>
          <p className="mt-4 text-lg text-black/60">{t('gift.text')}</p>

          <form className="mt-8 space-y-6 rounded-[32px] bg-white p-6 ring-1 ring-black/5" onSubmit={(e) => { e.preventDefault(); ask.mutate() }}>
            <label className="block">
              <span className="flex items-baseline justify-between text-sm font-semibold">{t('gift.age')} <b className="font-display text-2xl">{age}</b></span>
              <input type="range" min={1} max={99} value={age} onChange={(e) => setAge(Number(e.target.value))} className="mt-2 w-full accent-brick-red" />
              <span className="flex justify-between text-xs text-black/60"><span>1</span><span>18</span><span>99</span></span>
            </label>
            <fieldset>
              <legend className="text-sm font-semibold">{t('gift.budget')}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {BUDGETS.map((b) => (
                  <button type="button" key={b} onClick={() => setBudget(b)} aria-pressed={budget === b}
                    className={clsx('rounded-full px-4 py-2 text-sm font-semibold ring-1 transition', budget === b ? 'bg-ink text-white ring-ink' : 'ring-black/10 hover:ring-black/30')}>
                    {t('gift.upTo', { price: formatPrice(b, 0) })}
                  </button>
                ))}
                <input type="number" min={5} max={2000} value={budget} onChange={(e) => setBudget(Math.max(5, Math.min(2000, Number(e.target.value) || 5)))} className="input w-28 py-2" aria-label={t('gift.budget')} />
              </div>
            </fieldset>
            <label className="block">
              <span className="text-sm font-semibold">{t('gift.interests')}</span>
              <textarea className="input mt-2 min-h-24" maxLength={300} value={interests} onChange={(e) => setInterests(e.target.value)} placeholder={t('gift.interestsPh')} />
              <span className="mt-2 flex flex-wrap gap-1.5">
                {IDEAS.map((k) => (
                  <button type="button" key={k} onClick={() => setInterests((v) => (v ? v + ', ' : '') + t(k))} className="chip bg-black/5 hover:bg-black/10">+ {t(k)}</button>
                ))}
              </span>
            </label>
            <label className="block"><span className="text-sm font-semibold">{t('gift.occasion')}</span>
              <input className="input mt-2" maxLength={60} value={occasion} onChange={(e) => setOccasion(e.target.value)} placeholder={t('gift.occasionPh')} /></label>
            <button className="btn-yellow w-full py-4 text-base" disabled={ask.isPending}>
              {ask.isPending ? <LoaderCircle size={18} className="animate-spin" /> : <Wand2 size={18} />} {ask.isPending ? t('gift.thinking') : t('gift.find')}
            </button>
          </form>
        </div>

        <div aria-live="polite">
          <AnimatePresence mode="wait">
            {ask.data ? (
              <motion.div key={ask.submittedAt} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <p className="rounded-[24px] bg-brick-blue p-5 text-snow"><Sparkles size={18} className="mb-1 inline" /> {ask.data.summary}</p>
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  {ask.data.picks.map((p, i) => (
                    <motion.div key={p.set.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                      <SetCard set={p.set} index={i} />
                      <p className="mt-2 rounded-2xl bg-white p-3 text-sm leading-relaxed text-black/70 ring-1 ring-black/5">{p.reason}</p>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid h-full min-h-80 place-items-center rounded-[40px] bg-[#f6f3ec] p-10 text-center">
                <div>
                  <motion.div animate={{ rotate: [0, -6, 6, 0], y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 3 }}><GiftIcon size={72} className="mx-auto text-brick-red" /></motion.div>
                  <p className="mt-4 max-w-sm text-black/60">{t('gift.idle')}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
