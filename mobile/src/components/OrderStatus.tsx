import { router } from 'expo-router'
import type { Order, OrderStatus, SetCard } from '../lib/types'
import { api } from '../lib/api'
import { useCart } from '../store/cart'
import { toast } from '../store/toast'
import { translate, useT, type MessageKey } from '../i18n'
import { useColors } from '../theme'
import { Badge } from './ui'

export const STATUS_LABELS: Record<OrderStatus, MessageKey> = {
  PENDING_PAYMENT: 'order.pending', PAID: 'order.paid', ASSEMBLING: 'order.packing', SHIPPED: 'order.shipped', DELIVERED: 'order.delivered', CANCELLED: 'order.cancelled',
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const c = useColors()
  const t = useT()
  const [bg, fg] = {
    CANCELLED: [c.cardAlt, c.text],
    DELIVERED: [c.green, '#fff'],
    SHIPPED: [c.blue, '#fff'],
    PENDING_PAYMENT: ['#fcd34d', c.ink],
    PAID: [c.yellow, c.ink],
    ASSEMBLING: [c.yellow, c.ink],
  }[status]
  return <Badge label={t(STATUS_LABELS[status])} color={bg} textColor={fg} />
}

/** Puts every still-available set of an order back into the cart. */
export async function reorder(o: Order) {
  const ids = o.items.map((i) => i.setId).filter((id): id is number => id !== null)
  if (!ids.length) return
  const sets = await api<SetCard[]>('/sets/by-ids', { query: { ids: ids.join(',') } })
  let added = 0
  for (const item of o.items) {
    const s = sets.find((x) => x.id === item.setId)
    if (s && s.stock > 0) {
      useCart.getState().add(s, item.quantity)
      added++
    }
  }
  toast(added ? translate('order.reordered') : translate('order.nothingToReorder'), added ? 'ok' : 'error')
  if (added) router.navigate('/cart')
}
