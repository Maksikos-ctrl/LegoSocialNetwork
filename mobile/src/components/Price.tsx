import { Row, Txt } from './ui'
import { formatPrice } from '../lib/format'
import { useColors } from '../theme'
import { useLang } from '../i18n'

export function Price({ price, oldPrice, size = 16, color }: { price: number; oldPrice?: number | null; size?: number; color?: string }) {
  const c = useColors()
  useLang((s) => s.lang)
  return (
    <Row gap={6} style={{ flexWrap: 'wrap' }}>
      <Txt weight="900" size={size} style={oldPrice ? { color: c.red } : color ? { color } : undefined}>{formatPrice(price)}</Txt>
      {oldPrice ? <Txt muted size={size * 0.75} style={[{ textDecorationLine: 'line-through' }, color ? { color, opacity: 0.6 } : null]}>{formatPrice(oldPrice)}</Txt> : null}
    </Row>
  )
}
