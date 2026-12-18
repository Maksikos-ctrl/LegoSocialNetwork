import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'motion/react'
import { ArrowRight, BadgePercent, Copy, Gift, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { Page, SetCard as SetCardType } from '../lib/types'
import { useFacets, useFeatured, useThemes } from '../lib/queries'
import { formatPrice } from '../lib/format'
import { Brick } from '../components/Brick'
import { SetCard, SetCardSkeleton } from '../components/SetCard'
import { SetImage } from '../components/SetImage'
import { Reveal, SectionTitle } from '../components/Reveal'
import { CountUp } from '../components/CountUp'
import { useUi } from '../store/ui'
import { useRecent } from '../store/recent'
import { useT } from '../i18n'
import { Seo, siteUrl } from '../components/Seo'

const floating = [
  { color: '#e3000b', studs: 2, top: '8%', left: '4%', w: 80, r: -18, depth: 120 },
  { color: '#0057a8', studs: 3, top: '70%', left: '0%', w: 110, r: 12, depth: 200 },
  { color: '#00852b', studs: 1, top: '18%', left: '88%', w: 48, r: 22, depth: 160 },
  { color: '#ffffff', studs: 2, top: '82%', left: '82%', w: 76, r: -10, depth: 90 },
  { color: '#f97316', studs: 1, top: '50%', left: '94%', w: 40, r: 30, depth: 240 },
]

export default function Home() {
  const t = useT()
  return (
    <>
      <Seo description={t('seo.home')} path="/" jsonLd={{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'BrickHouse', url: siteUrl(), potentialAction: { '@type': 'SearchAction', target: `${siteUrl()}/catalog?q={query}`, 'query-input': 'required name=query' } }} />
      <Hero />
      <ThemeMarquee />
      <FeaturedSection />
      <ThemesBento />
      <PromoBanner />
      <DealsSection />
      <RecentSection />
      <Benefits />
    </>
  )
}

function Hero() {
  const t = useT()
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const imgY = useTransform(scrollYProgress, [0, 1], [0, 160])
  const imgRotate = useTransform(scrollYProgress, [0, 1], [0, -8])
  const textY = useTransform(scrollYProgress, [0, 1], [0, -80])
  const { data: featured } = useFeatured(4)
  const { data: facets } = useFacets()
  const hero = featured?.[0]
  const words = [t('home.title1'), t('home.title2'), t('home.title3')]

  return (
    <section ref={ref} className="relative overflow-hidden pb-20 pt-32 sm:pt-40">
      <div className="studs absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      {floating.map((b, i) => (
        <FloatingBrick key={i} {...b} progress={scrollYProgress} index={i} />
      ))}

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 lg:grid-cols-[1.1fr_1fr]">
        <motion.div style={{ y: textY }}>
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="chip mb-6 bg-white py-1.5 pl-1.5 pr-4 text-sm shadow-sm ring-1 ring-black/5"
          >
            <span className="rounded-full bg-brick-red px-2 py-0.5 text-white">NEW</span>
            {t('home.badge')}
          </motion.span>
          <h1 className="font-display text-[clamp(2.8rem,8vw,6.5rem)] font-black leading-[0.92] tracking-tight">
            {words.map((w, i) => (
              <span key={w} className="block overflow-hidden pb-2">
                <motion.span
                  className={i === 2 ? 'inline-block bg-brick-yellow px-3 -mx-1 rounded-2xl' : 'inline-block'}
                  initial={{ y: '110%', rotate: 6 }}
                  animate={{ y: 0, rotate: 0 }}
                  transition={{ duration: 0.9, delay: 0.1 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
                >
                  {w}
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mt-6 max-w-lg text-lg text-black/60"
          >
            {t('home.subtitle')}
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75 }} className="mt-8 flex flex-wrap gap-3">
            <Link to="/catalog" className="btn-primary px-8 py-4 text-base">
              {t('home.shop')} <ArrowRight size={18} />
            </Link>
            <Link to="/catalog?onSale=true" className="btn-ghost px-8 py-4 text-base">
              <BadgePercent size={18} /> {t('home.upTo')}
            </Link>
          </motion.div>
          <motion.dl initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="mt-12 flex gap-10">
            <Stat label={t('home.statSets')} value={<CountUp to={facets?.themes.reduce((n, th) => n + th.setCount, 0) ?? 0} />} />
            <Stat label={t('home.statThemes')} value={<CountUp to={facets?.themes.length ?? 0} />} />
            <Stat label={t('home.statPieces')} value={<CountUp to={facets?.maxPieces ?? 0} />} />
          </motion.dl>
        </motion.div>

        <motion.div style={{ y: imgY, rotate: imgRotate }} className="relative">
          <motion.div
            initial={{ scale: 0.6, opacity: 0, rotate: -12 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 80, damping: 14, delay: 0.2 }}
            className="relative aspect-square"
          >
            <div className="absolute inset-[6%] rounded-[38%_62%_55%_45%/45%_40%_60%_55%] bg-brick-yellow" style={{ animation: 'var(--animate-float)' }} />
            {hero && (
              <Link to={`/sets/${hero.slug}`} className="group absolute inset-0 grid place-items-center p-10">
                <SetImage src={hero.imageUrl} alt={hero.name} color="#e3000b" className="h-full w-full transition-transform duration-700 group-hover:scale-105" />
              </Link>
            )}
            {hero && (
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1 }}
                className="absolute bottom-6 right-0 rounded-3xl bg-white/90 p-4 shadow-xl backdrop-blur sm:right-4"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-black/60">{hero.theme.name}</p>
                <p className="max-w-[200px] font-display text-sm font-bold">{hero.name}</p>
                <p className="mt-1 font-display text-lg font-black">{formatPrice(hero.price)}</p>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}

function FloatingBrick(props: {
  color: string; studs: number; top: string; left: string; w: number; r: number; depth: number; index: number
  progress: ReturnType<typeof useScroll>['scrollYProgress']
}) {
  const y = useTransform(props.progress, [0, 1], [0, -props.depth])
  return (
    <motion.div
      className="pointer-events-none absolute hidden md:block"
      style={{ top: props.top, left: props.left, width: props.w, y }}
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.4 + props.index * 0.1, type: 'spring' }}
    >
      <div style={{ ['--r' as string]: `${props.r}deg`, animation: `float ${5 + props.index}s ease-in-out infinite` }}>
        <Brick color={props.color} studs={props.studs} className="w-full drop-shadow-xl" />
      </div>
    </motion.div>
  )
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-black/60">{label}</dt>
      <dd className="font-display text-3xl font-black">{value}</dd>
    </div>
  )
}

function ThemeMarquee() {
  const { data: themes } = useThemes()
  if (!themes?.length) return <div className="h-[72px]" />
  const row = [...themes, ...themes]
  return (
    <div className="relative -rotate-1 overflow-hidden border-y-2 border-ink bg-ink py-4 text-white">
      <div className="flex w-max animate-marquee gap-10 whitespace-nowrap hover:[animation-play-state:paused]">
        {row.map((t, i) => (
          <Link key={i} to={`/catalog?theme=${t.slug}`} className="flex items-center gap-3 font-display text-2xl font-bold transition hover:text-brick-yellow">
            <Brick color={t.color} studs={1} className="w-6" />
            {t.name}
          </Link>
        ))}
      </div>
    </div>
  )
}

function FeaturedSection() {
  const t = useT()
  const { data, isLoading } = useFeatured(8)
  return (
    <section className="mx-auto max-w-7xl px-6 pt-28">
      <SectionTitle
        eyebrow={t('home.bestEyebrow')}
        title={t('home.bestTitle')}
        action={<Link to="/catalog" className="btn-ghost">{t('home.fullCatalog')} <ArrowRight size={16} /></Link>}
      />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading ? Array.from({ length: 8 }, (_, i) => <SetCardSkeleton key={i} />) : data?.map((s, i) => <SetCard key={s.id} set={s} index={i} />)}
      </div>
    </section>
  )
}

function ThemesBento() {
  const t = useT()
  const { data: themes } = useThemes()
  const top = themes?.slice(0, 6) ?? []
  return (
    <section className="mx-auto max-w-7xl px-6 pt-28">
      <SectionTitle eyebrow={t('home.themesEyebrow')} title={t('home.themesTitle')} action={<Link to="/themes" className="btn-ghost">{t('home.allThemes')} <ArrowRight size={16} /></Link>} />
      <div className="grid auto-rows-[180px] gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {top.map((th, i) => (
          <Reveal key={th.slug} delay={i * 0.06} className={i === 0 ? 'sm:col-span-2 sm:row-span-2' : i === 3 ? 'lg:col-span-2' : ''}>
            <Link
              to={`/catalog?theme=${th.slug}`}
              className="group relative flex h-full flex-col justify-end overflow-hidden rounded-[32px] p-6 text-white"
              style={{ background: th.color }}
            >
              <div className="studs absolute inset-0 opacity-60 mix-blend-overlay" />
              <motion.div
                className="absolute -right-6 -top-6 w-40 opacity-90 transition-transform duration-500 group-hover:-rotate-12 group-hover:scale-110"
                aria-hidden
              >
                <Brick color="#ffffff" studs={2} className="w-full opacity-30" />
              </motion.div>
              <span className="relative text-sm font-semibold text-white/80">{t('common.sets', { count: th.setCount })}</span>
              <h3 className={`relative font-display font-black leading-none drop-shadow ${i === 0 ? 'text-5xl' : 'text-2xl'}`}>{th.name}</h3>
              <p className="relative mt-2 max-w-xs text-sm text-white/85">{th.tagline}</p>
              <span className="absolute bottom-6 right-6 grid size-11 place-items-center rounded-full bg-white text-ink transition-transform duration-300 group-hover:translate-x-1 group-hover:-rotate-45">
                <ArrowRight size={18} />
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function PromoBanner() {
  const t = useT()
  const toast = useUi((s) => s.toast)
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText('WELCOME15')
    } catch {
      /* clipboard may be unavailable */
    }
    setCopied(true)
    toast(t('home.promoCopied'))
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <section className="mx-auto max-w-7xl px-6 pt-28">
      <Reveal>
        <div className="relative overflow-hidden rounded-[40px] bg-brick-red px-8 py-14 text-white sm:px-14">
          <div className="studs absolute inset-0 opacity-40 mix-blend-overlay" />
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="absolute w-28"
              style={{ right: `${8 + i * 12}%`, top: `${15 + (i % 2) * 40}%` }}
              animate={{ y: [0, -18, 0], rotate: [i * 10, i * 10 + 12, i * 10] }}
              transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Brick color={['#ffd500', '#ffffff', '#0057a8'][i]} studs={i + 1} className="w-full drop-shadow-2xl" />
            </motion.div>
          ))}
          <div className="relative max-w-xl">
            <Gift size={40} />
            <h2 className="mt-4 font-display text-4xl font-black leading-tight sm:text-5xl">{t('home.promoTitle')}</h2>
            <p className="mt-3 text-lg text-white/85">{t('home.promoText')}</p>
            <motion.button whileTap={{ scale: 0.95 }} onClick={copy} className="mt-8 inline-flex items-center gap-3 rounded-2xl border-2 border-dashed border-white/70 bg-white/10 px-6 py-4 font-display text-xl font-black tracking-widest backdrop-blur">
              WELCOME15 <Copy size={18} className={copied ? 'text-brick-yellow' : ''} />
            </motion.button>
          </div>
        </div>
      </Reveal>
    </section>
  )
}

function DealsSection() {
  const t = useT()
  const { data } = useQuery({
    queryKey: ['deals'],
    queryFn: () => api<Page<SetCardType>>('/sets', { query: { onSale: true, size: 4, sort: 'rating' } }),
  })
  if (!data?.content.length) return null
  return (
    <section className="mx-auto max-w-7xl px-6 pt-28">
      <SectionTitle eyebrow={t('home.dealsEyebrow')} title={t('home.dealsTitle')} action={<Link to="/catalog?onSale=true" className="btn-ghost">{t('home.allDeals')} <ArrowRight size={16} /></Link>} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {data.content.map((s, i) => <SetCard key={s.id} set={s} index={i} />)}
      </div>
    </section>
  )
}

function RecentSection() {
  const t = useT()
  const items = useRecent((s) => s.items)
  if (items.length < 2) return null
  return (
    <section className="mx-auto max-w-7xl px-6 pt-28">
      <SectionTitle eyebrow={t('home.recentEyebrow')} title={t('home.recentTitle')} />
      <div className="-mx-6 flex snap-x snap-mandatory gap-5 overflow-x-auto px-6 pb-6 [scrollbar-width:none]">
        {items.map((s, i) => (
          <div key={s.id} className="w-[280px] shrink-0 snap-start">
            <SetCard set={s} index={i} />
          </div>
        ))}
      </div>
    </section>
  )
}

function Benefits() {
  const t = useT()
  const items = [
    { icon: Truck, title: t('home.b1Title'), text: t('home.b1Text') },
    { icon: ShieldCheck, title: t('home.b2Title'), text: t('home.b2Text') },
    { icon: RotateCcw, title: t('home.b3Title'), text: t('home.b3Text') },
  ]
  return (
    <section className="mx-auto grid max-w-7xl gap-4 px-6 pt-28 md:grid-cols-3">
      {items.map((b, i) => (
        <Reveal key={b.title} delay={i * 0.1}>
          <div className="flex h-full gap-4 rounded-[28px] bg-white p-6 ring-1 ring-black/5">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brick-yellow">
              <b.icon size={22} />
            </span>
            <div>
              <h3 className="font-display font-bold">{b.title}</h3>
              <p className="mt-1 text-sm text-black/60">{b.text}</p>
            </div>
          </div>
        </Reveal>
      ))}
    </section>
  )
}
