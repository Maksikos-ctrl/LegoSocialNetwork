import { Link } from 'react-router-dom'
import { Brick } from './Brick'

export function Footer() {
  return (
    <footer className="relative mt-32 overflow-hidden bg-ink text-white">
      <div className="studs absolute inset-0 opacity-[0.15] invert" />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2">
            <Brick studs={2} className="w-10" />
            <span className="font-display text-2xl font-black">BrickHouse</span>
          </div>
          <p className="mt-4 max-w-sm text-white/60">
            LEGO sets for kids and grown-ups. Genuine sets, fair prices and fast delivery across Europe.
          </p>
        </div>
        <div>
          <h4 className="mb-4 font-display text-sm font-semibold uppercase tracking-widest text-white/40">Shop</h4>
          <ul className="space-y-2 text-white/75">
            <li><Link to="/catalog" className="hover:text-brick-yellow">Catalog</Link></li>
            <li><Link to="/themes" className="hover:text-brick-yellow">Themes</Link></li>
            <li><Link to="/catalog?onSale=true" className="hover:text-brick-yellow">Deals</Link></li>
            <li><Link to="/wishlist" className="hover:text-brick-yellow">Wishlist</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 font-display text-sm font-semibold uppercase tracking-widest text-white/40">Help</h4>
          <ul className="space-y-2 text-white/75">
            <li>Free delivery over €99</li>
            <li>30-day returns</li>
            <li>Promo code <b className="text-brick-yellow">WELCOME15</b></li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10 px-6 py-6 text-center text-xs text-white/40">
        LEGO® is a trademark of the LEGO Group, which does not sponsor or endorse this site. Set images: Rebrickable.
      </div>
    </footer>
  )
}
