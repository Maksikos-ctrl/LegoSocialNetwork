import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { ImagePlus, LoaderCircle, Tag } from 'lucide-react'
import clsx from 'clsx'
import { api, ApiError } from '../lib/api'
import type { Listing, ListingCondition, ListingKind } from '../lib/types'
import { formatPrice } from '../lib/format'
import { useUi } from '../store/ui'
import { useT } from '../i18n'
import { SetPicker, usePresetSet, type PickedSet } from '../components/SetPicker'
import { Seo } from '../components/Seo'

const SUGGEST: Record<ListingCondition, number> = { SEALED: 0.9, COMPLETE: 0.7, INCOMPLETE: 0.45 }

export default function MarketSell() {
  const t = useT()
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)
  const [set, setSet] = useState<PickedSet | null>(null)
  const [searchParams] = useSearchParams()
  usePresetSet(searchParams.get('set'), setSet)
  const [condition, setCondition] = useState<ListingCondition>('COMPLETE')
  const [kind, setKind] = useState<ListingKind>('SALE')
  const [price, setPrice] = useState('')
  const [wants, setWants] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!file) { setPreview(null); return }
    const url = URL.createObjectURL(file); setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const create = useMutation({
    mutationFn: () => {
      const form = new FormData()
      form.append('setId', String(set!.id))
      form.append('condition', condition)
      form.append('kind', kind)
      if (kind !== 'TRADE') form.append('price', price)
      if (wants.trim()) form.append('wants', wants.trim())
      if (description.trim()) form.append('description', description.trim())
      if (location.trim()) form.append('location', location.trim())
      if (file) form.append('image', file)
      return api<Listing>('/market/listings', { method: 'POST', form })
    },
    onSuccess: (l) => { toast(t('market.published')); navigate(`/market/${l.id}`) },
    onError: (e) => toast(e instanceof ApiError ? Object.values(e.fields)[0] ?? e.message : t('common.error'), 'error'),
  })

  const suggested = set ? Math.round(set.price * SUGGEST[condition]) : null
  return (
    <div className="mx-auto max-w-3xl px-6 pt-32">
      <Seo title={t('market.sell')} noindex />
      <h1 className="font-display text-4xl font-black">{t('market.sell')}</h1>
      <p className="mt-2 text-black/60">{t('market.sellText')}</p>
      <form className="mt-8 space-y-5" onSubmit={(e) => { e.preventDefault(); if (set) create.mutate() }}>
        <div><span className="mb-1.5 block text-sm font-semibold">{t('market.whichSet')}</span><SetPicker value={set} onChange={setSet} label={t('moc.basePh')} /></div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">{t('market.conditionLabel')}</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {(['SEALED', 'COMPLETE', 'INCOMPLETE'] as const).map((c) => (
              <button type="button" key={c} onClick={() => setCondition(c)} aria-pressed={condition === c}
                className={clsx('rounded-2xl p-3 text-left text-sm ring-1 transition', condition === c ? 'bg-brick-yellow/30 ring-brick-yellow' : 'bg-white ring-black/10 hover:ring-black/25')}>
                <b className="block">{t(`market.condition.${c}`)}</b><span className="text-xs text-black/60">{t(`market.conditionHint.${c}`)}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">{t('market.kindLabel')}</legend>
          <div className="inline-flex rounded-full bg-black/5 p-1">
            {(['SALE', 'SALE_OR_TRADE', 'TRADE'] as const).map((k) => (
              <button type="button" key={k} onClick={() => setKind(k)} aria-pressed={kind === k}
                className={clsx('rounded-full px-4 py-2 text-sm font-semibold transition', kind === k ? 'bg-ink text-white' : 'text-black/60')}>{t(`market.kind.${k}`)}</button>
            ))}
          </div>
        </fieldset>
        {kind !== 'TRADE' && (
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t('market.price')}</span>
            <div className="flex items-center gap-3">
              <input type="number" min={1} max={20000} step="0.01" className="input w-40" value={price} onChange={(e) => setPrice(e.target.value)} required />
              {suggested != null && <button type="button" className="flex items-center gap-1 text-sm text-black/60 hover:text-ink" onClick={() => setPrice(String(suggested))}><Tag size={14} /> {t('market.suggested', { price: formatPrice(suggested, 0), retail: formatPrice(set!.price) })}</button>}
            </div>
          </label>
        )}
        {kind !== 'SALE' && (
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t('market.wants')}</span>
            <input className="input" maxLength={200} value={wants} onChange={(e) => setWants(e.target.value)} placeholder={t('market.wantsPh')} required /></label>
        )}
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t('moc.fieldDescription')}</span>
          <textarea className="input min-h-28" maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('market.descriptionPh')} /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t('market.location')}</span>
          <input className="input" maxLength={80} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Bratislava" /></label>
        <div>
          <span className="mb-1.5 block text-sm font-semibold">{t('market.photo')}</span>
          <button type="button" onClick={() => input.current?.click()} className="flex w-full items-center gap-4 rounded-2xl border-2 border-dashed border-black/15 p-4 text-left text-sm text-black/60 hover:border-black/30">
            {preview ? <img src={preview} alt="" className="size-20 rounded-xl object-cover" /> : <ImagePlus size={28} />}
            <span>{t('market.photoHint')}</span>
          </button>
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
        <button className="btn-yellow w-full py-4" disabled={!set || create.isPending}>{create.isPending && <LoaderCircle size={18} className="animate-spin" />} {t('market.publish')}</button>
      </form>
    </div>
  )
}
