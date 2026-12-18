import { Link } from 'react-router-dom'
import { Brick } from './Brick'
import { useT } from '../i18n'

export function Footer() {
  const t = useT()
  return (
    <footer className="keep-palette relative mt-32 overflow-hidden bg-ink text-white dark:border-t dark:border-white/10">
      <div className="studs absolute inset-0 opacity-[0.15] invert" />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2">
            <Brick studs={2} className="w-10" />
            <span className="font-display text-2xl font-black">BrickHouse</span>
          </div>
          <p className="mt-4 max-w-sm text-white/60">
            {t('footer.about')}
          </p>
        </div>
        <div>
          <h2 className="mb-4 font-display text-sm font-semibold uppercase tracking-widest text-white/40">{t('footer.shop')}</h2>
          <ul className="space-y-2 text-white/75">
            <li><Link to="/catalog" className="hover:text-brick-yellow">{t('nav.catalog')}</Link></li>
            <li><Link to="/themes" className="hover:text-brick-yellow">{t('nav.themes')}</Link></li>
            <li><Link to="/catalog?onSale=true" className="hover:text-brick-yellow">{t('nav.deals')}</Link></li>
            <li><Link to="/wishlist" className="hover:text-brick-yellow">{t('nav.wishlist')}</Link></li>
            <li><Link to="/mocs" className="hover:text-brick-yellow">{t('nav.mocs')}</Link></li>
            <li><Link to="/market" className="hover:text-brick-yellow">{t('nav.market')}</Link></li>
            <li><Link to="/gift" className="hover:text-brick-yellow">{t('nav.gift')}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 font-display text-sm font-semibold uppercase tracking-widest text-white/40">{t('footer.help')}</h2>
          <ul className="space-y-2 text-white/75">
            <li>{t('footer.freeDelivery')}</li>
            <li>{t('footer.returns')}</li>
            <li>{t('footer.promo')} <b className="text-brick-yellow">WELCOME15</b></li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10 px-6 py-6 text-center text-xs text-white/40">
        {t('footer.legal')}
      </div>
    </footer>
  )
}
