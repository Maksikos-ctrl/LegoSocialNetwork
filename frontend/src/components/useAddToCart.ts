import { useCart } from '../store/cart'
import { useUi } from '../store/ui'
import type { SetCard } from '../lib/types'
import { translate } from '../i18n'

/** Adds a set to the cart and launches the "fly to cart" animation from the given element. */
export function useAddToCart() {
  const add = useCart((s) => s.add)
  const fly = useUi((s) => s.fly)
  const toast = useUi((s) => s.toast)
  return (set: SetCard, from?: HTMLElement | null, qty = 1) => {
    if (set.stock <= 0) {
      toast(translate('common.soldOut'), 'error')
      return
    }
    add(set, qty)
    if (from) fly(set.imageUrl, from.getBoundingClientRect())
    toast(translate('common.addedToCart', { name: set.name }))
  }
}
