import { FlatList, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { Points, PointsReason } from '../lib/types'
import { formatDateTime, formatNumber, formatPrice } from '../lib/format'
import { useColors } from '../theme'
import { useT, type MessageKey } from '../i18n'
import { Card, Loading, Row, Txt } from '../components/ui'

const REASONS: Record<PointsReason, MessageKey> = {
  WELCOME: 'points.welcome', PURCHASE: 'points.purchase', REVIEW: 'points.review', REDEEM: 'points.redeem', REFUND: 'points.refund',
}

export default function PointsScreen() {
  const c = useColors()
  const t = useT()
  const { data } = useQuery({ queryKey: ['points'], queryFn: () => api<Points>('/me/points') })
  if (!data) return <Loading />
  return (
    <FlatList
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{ padding: 16, gap: 10 }}
      data={data.history}
      keyExtractor={(_, i) => String(i)}
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 8 }}>
          <View style={{ backgroundColor: c.yellow, borderRadius: 20, padding: 18 }}>
            <Txt weight="700" style={{ color: c.ink }}>{t('points.balance')}</Txt>
            <Txt size={36} weight="900" style={{ color: c.ink }}>{formatNumber(data.balance)}</Txt>
            <Txt style={{ color: c.ink }}>{t('points.worth', { value: formatPrice(data.balanceValue) })}</Txt>
          </View>
          <Card style={{ gap: 4 }}>
            <Txt weight="700">{t('points.howTitle')}</Txt>
            <Txt muted size={13}>{t('points.how', { perEuro: data.perEuro, review: data.reviewBonus, value: formatPrice(data.pointValue * 100) })}</Txt>
          </Card>
        </View>
      }
      renderItem={({ item }) => (
        <Card style={{ padding: 12 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Txt weight="600">{t(REASONS[item.reason])}{item.reference ? ` · ${item.reference}` : ''}</Txt>
              <Txt muted size={12}>{formatDateTime(item.createdAt)}</Txt>
            </View>
            <Txt weight="900" style={{ color: item.amount >= 0 ? c.green : c.red }}>{item.amount > 0 ? '+' : ''}{formatNumber(item.amount)}</Txt>
          </Row>
        </Card>
      )}
    />
  )
}
