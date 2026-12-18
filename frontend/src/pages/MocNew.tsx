import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowDown, ArrowUp, ImagePlus, LoaderCircle, Plus, Rocket, Trash2, X } from 'lucide-react'
import clsx from 'clsx'
import { api, ApiError } from '../lib/api'
import type { MocDetails, ParsedParts } from '../lib/types'
import { formatNumber, formatPrice } from '../lib/format'
import { useUi } from '../store/ui'
import { useT } from '../i18n'
import { PartSwatch } from '../components/Mosaic'
import { SetPicker, usePresetSet, type PickedSet } from '../components/SetPicker'
import { Seo } from '../components/Seo'

const EXAMPLE = `3001, Red, 8
3004, White, 12
3039, Dark Bluish Gray, 6
3023, Tan, 10`

/** The MOC builder: photo, story, steps and a parts list that is checked as you type. */
export default function MocNew() {
  const t = useT()
  const navigate = useNavigate()
  const toast = useUi((s) => s.toast)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')
  const [base, setBase] = useState<PickedSet | null>(null)
  const [searchParams] = useSearchParams()
  usePresetSet(searchParams.get('base'), setBase)
  const [steps, setSteps] = useState<string[]>([''])
  const [parts, setParts] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [quick, setQuick] = useState({ part: '', color: 'Red', qty: 1 })
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!file) { setPreview(null); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const colors = useQuery({ queryKey: ['moc-colors'], queryFn: () => api<Record<string, string>>('/mocs/colors'), staleTime: Infinity })
  const [debounced, setDebounced] = useState('')
  useEffect(() => { const id = setTimeout(() => setDebounced(parts), 400); return () => clearTimeout(id) }, [parts])
  const parsed = useQuery({
    queryKey: ['parts-preview', debounced],
    queryFn: () => api<ParsedParts>('/mocs/parts/preview', { method: 'POST', body: { parts: debounced } }),
    enabled: debounced.trim().length > 0,
    retry: false,
  })

  const publish = useMutation({
    mutationFn: () => {
      const form = new FormData()
      if (file) form.append('image', file)
      form.append('title', title.trim())
      if (description.trim()) form.append('description', description.trim())
      form.append('difficulty', difficulty)
      if (base) form.append('baseSetId', String(base.id))
      form.append('steps', JSON.stringify(steps.map((s) => s.trim()).filter(Boolean)))
      form.append('parts', parts)
      return api<MocDetails>('/mocs', { method: 'POST', form })
    },
    onSuccess: (m) => { toast(t('moc.published')); navigate(`/mocs/${m.moc.slug}`) },
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })

  const addQuick = () => {
    if (!quick.part.trim()) return
    setParts((p) => `${p.trim() ? p.trimEnd() + '\n' : ''}${quick.part.trim()}, ${quick.color}, ${quick.qty}`)
    setQuick((q) => ({ ...q, part: '', qty: 1 }))
  }
  const pick = (f?: File | null) => {
    if (!f) return
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { toast(t('community.badType'), 'error'); return }
    if (f.size > 6_000_000) { toast(t('community.tooLarge'), 'error'); return }
    setFile(f)
  }
  const moveStep = (i: number, d: number) => setSteps((s) => {
    const next = [...s]; const j = i + d
    if (j < 0 || j >= next.length) return s
    ;[next[i], next[j]] = [next[j], next[i]]
    return next
  })

  const canPublish = title.trim().length >= 3 && parsed.data && !parsed.isError && debounced === parts

  return (
    <div className="mx-auto max-w-6xl px-6 pt-32">
      <Seo title={t('moc.create')} noindex />
      <h1 className="font-display text-4xl font-black sm:text-5xl">{t('moc.create')}</h1>
      <p className="mt-2 max-w-2xl text-black/60">{t('moc.createText')}</p>

      <form className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.1fr]" onSubmit={(e) => { e.preventDefault(); if (canPublish) publish.mutate() }}>
        <div className="space-y-5">
          <button type="button" onClick={() => input.current?.click()}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}
            className={clsx('relative grid w-full place-items-center overflow-hidden rounded-[28px] border-2 border-dashed transition hover:border-black/30', preview ? 'border-transparent' : 'aspect-[4/3] border-black/15')}>
            {preview ? <img src={preview} alt="" className="w-full rounded-[28px] object-cover" /> : (
              <span className="flex flex-col items-center gap-2 p-6 text-center text-sm text-black/60">
                <ImagePlus size={36} className="text-black/35" /><b className="text-ink">{t('moc.photo')}</b>{t('moc.photoHint')}
              </span>
            )}
            {preview && <span role="button" tabIndex={0} onClick={(e) => { e.stopPropagation(); setFile(null) }} className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/90" aria-label={t('common.remove')}><X size={16} /></span>}
          </button>
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />

          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t('moc.fieldTitle')}</span>
            <input className="input" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder={t('moc.titlePh')} required /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">{t('moc.fieldDescription')}</span>
            <textarea className="input min-h-28" value={description} maxLength={4000} onChange={(e) => setDescription(e.target.value)} placeholder={t('moc.descriptionPh')} /></label>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{t('moc.fieldDifficulty')}</legend>
            <div className="inline-flex rounded-full bg-black/5 p-1">
              {(['easy', 'medium', 'hard'] as const).map((d) => (
                <button type="button" key={d} onClick={() => setDifficulty(d)} aria-pressed={difficulty === d}
                  className={clsx('rounded-full px-4 py-2 text-sm font-semibold transition', difficulty === d ? 'bg-ink text-white' : 'text-black/60')}>{t(`moc.difficulty.${d}`)}</button>
              ))}
            </div>
          </fieldset>
          <div><span className="mb-1.5 block text-sm font-semibold">{t('moc.fieldBase')}</span><SetPicker value={base} onChange={setBase} label={t('moc.basePh')} /></div>

          <div>
            <span className="mb-1.5 block text-sm font-semibold">{t('moc.instructions')}</span>
            <ol className="space-y-2">
              <AnimatePresence initial={false}>
                {steps.map((s, i) => (
                  <motion.li key={i} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="flex gap-2">
                    <span className="mt-2 grid size-8 shrink-0 place-items-center rounded-lg bg-brick-yellow text-sm font-black">{i + 1}</span>
                    <textarea className="input min-h-16 flex-1" value={s} maxLength={1000} placeholder={t('moc.stepPh')} aria-label={t('moc.step', { n: i + 1 })}
                      onChange={(e) => setSteps((all) => all.map((x, j) => (j === i ? e.target.value : x)))} />
                    <span className="flex flex-col">
                      <button type="button" onClick={() => moveStep(i, -1)} className="grid size-7 place-items-center rounded-lg text-black/60 hover:bg-black/5" aria-label={t('moc.up')}><ArrowUp size={14} /></button>
                      <button type="button" onClick={() => moveStep(i, 1)} className="grid size-7 place-items-center rounded-lg text-black/60 hover:bg-black/5" aria-label={t('moc.down')}><ArrowDown size={14} /></button>
                      <button type="button" onClick={() => setSteps((all) => all.length > 1 ? all.filter((_, j) => j !== i) : [''])} className="grid size-7 place-items-center rounded-lg text-black/60 hover:bg-black/5 hover:text-brick-red" aria-label={t('common.remove')}><Trash2 size={14} /></button>
                    </span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ol>
            <button type="button" className="btn-ghost mt-2 py-2 text-sm" onClick={() => setSteps((s) => (s.length < 60 ? [...s, ''] : s))}><Plus size={16} /> {t('moc.addStep')}</button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-[28px] bg-white p-5 ring-1 ring-black/5">
            <h2 className="font-display text-lg font-bold">{t('moc.partsList')}</h2>
            <p className="mt-1 text-sm text-black/60">{t('moc.partsFormat')}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <input className="input w-28 flex-none" value={quick.part} onChange={(e) => setQuick({ ...quick, part: e.target.value })} placeholder="3001" aria-label={t('moc.part')}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addQuick() } }} />
              <select className="input min-w-40 flex-1" value={quick.color} onChange={(e) => setQuick({ ...quick, color: e.target.value })} aria-label={t('moc.color')}>
                {Object.keys(colors.data ?? { red: '' }).map((c) => <option key={c} value={c.replace(/\b\w/g, (x) => x.toUpperCase())}>{c.replace(/\b\w/g, (x) => x.toUpperCase())}</option>)}
              </select>
              <input type="number" min={1} max={9999} className="input w-20 flex-none" value={quick.qty} onChange={(e) => setQuick({ ...quick, qty: Math.max(1, Number(e.target.value) || 1) })} aria-label={t('moc.qty')} />
              <button type="button" className="btn-primary px-4" onClick={addQuick} aria-label={t('moc.addPart')}><Plus size={18} /></button>
            </div>
            <textarea className="input mt-3 min-h-44 font-mono text-sm" value={parts} onChange={(e) => setParts(e.target.value)} placeholder={EXAMPLE} aria-label={t('moc.partsList')} spellCheck={false} />
            {!parts && <button type="button" className="mt-2 text-sm font-semibold underline" onClick={() => setParts(EXAMPLE)}>{t('moc.useExample')}</button>}
          </div>

          <div className="rounded-[28px] bg-white p-5 ring-1 ring-black/5" aria-live="polite">
            {parsed.isError ? (
              <p className="text-sm font-medium text-brick-red">{parsed.error instanceof ApiError ? parsed.error.message : t('common.error')}</p>
            ) : parsed.data && parts.trim() ? (
              <>
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display font-bold">{t('moc.understood', { count: parsed.data.parts.length })}</h3>
                  <span className="text-sm text-black/60">{formatNumber(parsed.data.pieces)} {t('moc.pieces').toLowerCase()} · <b className="text-ink">{formatPrice(parsed.data.total)}</b></span>
                </div>
                <ul className="mt-3 max-h-80 divide-y divide-black/5 overflow-y-auto">
                  {parsed.data.parts.map((p) => (
                    <li key={p.partNumber + p.color} className="flex items-center gap-3 py-2 text-sm">
                      <PartSwatch color={p.colorHex} className="size-7 shrink-0" />
                      <span className="min-w-0 flex-1"><b className="block truncate">{p.name}</b><span className="text-xs text-black/60">#{p.partNumber} · {p.color}</span></span>
                      <span className="tabular-nums">× {p.quantity}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : <p className="text-sm text-black/60">{t('moc.previewEmpty')}</p>}
          </div>

          <button className="btn-yellow w-full py-4 text-base" disabled={!canPublish || publish.isPending}>
            {publish.isPending ? <LoaderCircle size={18} className="animate-spin" /> : <Rocket size={18} />} {t('moc.publish')}
          </button>
        </div>
      </form>
    </div>
  )
}
