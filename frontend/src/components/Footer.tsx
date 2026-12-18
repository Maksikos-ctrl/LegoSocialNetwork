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
            Магазин наборов LEGO для детей и взрослых. Оригинальные наборы, честные цены и быстрая доставка по Европе.
          </p>
        </div>
        <div>
          <h4 className="mb-4 font-display text-sm font-semibold uppercase tracking-widest text-white/40">Магазин</h4>
          <ul className="space-y-2 text-white/75">
            <li><Link to="/catalog" className="hover:text-brick-yellow">Каталог</Link></li>
            <li><Link to="/themes" className="hover:text-brick-yellow">Серии</Link></li>
            <li><Link to="/catalog?onSale=true" className="hover:text-brick-yellow">Скидки</Link></li>
            <li><Link to="/wishlist" className="hover:text-brick-yellow">Избранное</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 font-display text-sm font-semibold uppercase tracking-widest text-white/40">Покупателям</h4>
          <ul className="space-y-2 text-white/75">
            <li>Бесплатная доставка от 99 €</li>
            <li>Возврат 30 дней</li>
            <li>Промокод <b className="text-brick-yellow">WELCOME15</b></li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10 px-6 py-6 text-center text-xs text-white/40">
        LEGO® является торговой маркой LEGO Group, которая не спонсирует и не одобряет этот сайт. Изображения наборов: Rebrickable.
      </div>
    </footer>
  )
}
