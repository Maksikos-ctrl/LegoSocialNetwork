import { StyleSheet, View } from 'react-native'
import type { Quote } from '../lib/types'
import { formatPrice } from '../lib/format'
import { useColors } from '../theme'
import { useT } from '../i18n'
import { Row, Txt } from './ui'

export function Totals({ q }: { q: Quote }) {
  const c = useColors()
  const t = useT()
  const line = (label: string, value: string, color?: string) => (
    <Row style={{ justifyContent: 'space-between' }}>
      <Txt muted>{label}</Txt>
      <Txt weight="600" style={color ? { color } : undefined}>{value}</Txt>
    </Row>
  )
  return (
    <View style={{ gap: 8 }}>
      {line(t('cart.subtotal'), formatPrice(q.subtotal))}
      {q.discount > 0 && line(`${t('cart.promo')} ${q.promoCode ?? ''}`, `−${formatPrice(q.discount)}`, c.green)}
      {q.pointsDiscount > 0 && line(t('checkout.pointsUsed', { count: q.pointsUsed }), `−${formatPrice(q.pointsDiscount)}`, c.green)}
      {line(t('cart.shipping'), q.shipping === 0 ? t('cart.free') : formatPrice(q.shipping))}
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.border, marginVertical: 4 }} />
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt size={18} weight="900">{t('cart.total')}</Txt>
        <Txt size={18} weight="900">{formatPrice(q.total)}</Txt>
      </Row>
      {q.pointsToEarn > 0 && <Txt size={12} muted>{t('cart.pointsToEarn', { count: q.pointsToEarn })}</Txt>}
    </View>
  )
}
