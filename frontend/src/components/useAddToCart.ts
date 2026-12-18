import { useCart } from '../store/cart'
import { useUi } from '../store/ui'
import type { SetCard } from '../lib/types'

/** Adds a set to the cart and launches the "fly to cart" animation from the given element. */
export function useAddToCart() {
  const add = useCart((s) => s.add)
  const fly = useUi((s) => s.fly)
  const toast = useUi((s) => s.toast)
  return (set: SetCard, from?: HTMLElement | null, qty = 1) => {
    if (set.stock <= 0) {
      toast('This set is sold out', 'error')
      return
    }
    add(set, qty)
    if (from) fly(set.imageUrl, from.getBoundingClientRect())
    toast(`${set.name} added to cart`)
  }
}
