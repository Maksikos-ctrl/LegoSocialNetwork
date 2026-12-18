import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { useThemes } from '../lib/queries'
import { Brick } from '../components/Brick'
import { plural } from '../lib/format'

export default function Themes() {
  const { data: themes, isLoading } = useThemes()
  return (
    <div className="mx-auto max-w-7xl px-6 pt-32">
      <h1 className="font-display text-5xl font-black tracking-tight sm:text-6xl">Серии</h1>
      <p className="mt-3 max-w-xl text-black/55">От космических саг до ботанических садов: выберите вселенную и соберите её целиком.</p>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading && Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-56" />)}
        {themes?.map((t, i) => (
          <motion.div key={t.slug} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 3) * 0.08 }}>
            <Link to={`/catalog?theme=${t.slug}`} className="group relative flex h-56 flex-col justify-between overflow-hidden rounded-[32px] p-7 text-white" style={{ background: t.color }}>
              <div className="studs absolute inset-0 opacity-50 mix-blend-overlay" />
              <motion.div className="absolute -bottom-6 -right-6 w-44" whileHover={{ rotate: -10 }}>
                <Brick color="#ffffff" studs={3} className="w-full opacity-25 transition-transform duration-500 group-hover:-translate-y-4 group-hover:scale-110" />
              </motion.div>
              <span className="relative text-sm font-semibold text-white/80">{t.setCount} {plural(t.setCount, 'набор', 'набора', 'наборов')}</span>
              <div className="relative">
                <h2 className="font-display text-3xl font-black drop-shadow">{t.name}</h2>
                <p className="mt-1 text-sm text-white/85">{t.tagline}</p>
              </div>
              <span className="absolute right-6 top-6 grid size-11 place-items-center rounded-full bg-white text-ink transition-transform group-hover:-rotate-45">
                <ArrowRight size={18} />
              </span>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
