import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import * as WebBrowser from 'expo-web-browser'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, errorText } from '../../lib/api'
import type { Order, OrderStatus } from '../../lib/types'
import { useRefreshMe } from '../../lib/queries'
import { formatDate, formatDateTime, formatPrice } from '../../lib/format'
import { useColors } from '../../theme'
import { toast } from '../../store/toast'
import { useT, type MessageKey } from '../../i18n'
import { SetImage } from '../../components/SetImage'
import { StatusBadge, reorder } from '../../components/OrderStatus'
import { Button, Card, Empty, Loading, Row, SectionTitle, Txt, type IconName } from '../../components/ui'

const FLOW: { status: OrderStatus; label: MessageKey; icon: IconName }[] = [
  { status: 'PAID', label: 'order.paid', icon: 'card-outline' },
  { status: 'ASSEMBLING', label: 'order.packing', icon: 'cube-outline' },
  { status: 'SHIPPED', label: 'order.shipped', icon: 'car-outline' },
  { status: 'DELIVERED', label: 'order.delivered', icon: 'checkmark' },
]

const LIVE: OrderStatus[] = ['PENDING_PAYMENT', 'PAID', 'ASSEMBLING', 'SHIPPED']

export default function OrderScreen() {
  const { number, new: fresh } = useLocalSearchParams<{ number: string; new?: string }>()
  const c = useColors()
  const t = useT()
  const qc = useQueryClient()
  const refreshMe = useRefreshMe()

  const { data: o, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['order', number],
    queryFn: () => api<Order>(`/orders/${number}`),
    // the demo timeline moves on by itself: keep the screen live while the order is underway
    refetchInterval: (q) => (q.state.data && LIVE.includes(q.state.data.status) ? 15_000 : false),
  })

  const cancel = useMutation({
    mutationFn: () => api<Order>(`/orders/${number}/cancel`, { method: 'POST' }),
    onSuccess: (next) => {
      qc.setQueryData(['order', number], next)
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: ['sets'] })
      refreshMe()
      toast(t('order.cancelledToast'))
    },
    onError: (e) => toast(errorText(e), 'error'),
  })

  const pay = useMutation({
    mutationFn: () => api<{ paymentUrl: string }>(`/orders/${number}/pay`, { method: 'POST' }),
    onSuccess: async (r) => {
      await WebBrowser.openBrowserAsync(r.paymentUrl).catch(() => undefined)
      refetch()
    },
    onError: (e) => toast(errorText(e), 'error'),
  })

  if (isLoading) return <Loading />
  if (isError || !o) {
    return <View style={{ flex: 1, backgroundColor: c.bg }}><Empty icon="receipt-outline" title={t('order.notFound')} /></View>
  }

  const current = FLOW.findIndex((f) => f.status === o.status)
  const at = (s: OrderStatus) => o.timeline.find((e) => e.status === s)?.at

  const confirmCancel = () =>
    Alert.alert(t('order.cancelTitle'), t('order.cancelText'), [
      { text: t('common.no'), style: 'cancel' },
      { text: t('order.cancel'), style: 'destructive', onPress: () => cancel.mutate() },
    ])

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch() }} tintColor={c.text} />}
    >
      {fresh && o.status !== 'PENDING_PAYMENT' && o.status !== 'CANCELLED' && (
        <View style={[styles.hero, { backgroundColor: c.yellow }]}>
          <Ionicons name="sparkles" size={28} color={c.ink} />
          <Txt size={20} weight="900" style={{ color: c.ink }}>{t('order.thanks')}</Txt>
          <Txt style={{ color: c.ink }}>{t('order.thanksText', { count: o.pointsEarned })}</Txt>
        </View>
      )}

      <Row style={{ justifyContent: 'space-between' }}>
        <View>
          <Txt size={22} weight="900">№ {o.number}</Txt>
          <Txt muted size={13}>{formatDate(o.createdAt)}</Txt>
        </View>
        <StatusBadge status={o.status} />
      </Row>

      {o.status === 'PENDING_PAYMENT' && (
        <Card style={{ gap: 10 }}>
          <Txt weight="700">{t('order.awaitingPayment')}</Txt>
          <Txt muted size={13}>{t('order.awaitingPaymentText')}</Txt>
          <Button variant="yellow" icon="card-outline" title={t('order.payNow')} loading={pay.isPending} onPress={() => pay.mutate()} />
        </Card>
      )}

      {o.status !== 'CANCELLED' && o.status !== 'PENDING_PAYMENT' && (
        <Card style={{ gap: 0 }}>
          {FLOW.map((f, i) => {
            const done = i <= current
            const when = at(f.status)
            return (
              <Row key={f.status} gap={12} style={{ alignItems: 'flex-start' }}>
                <View style={{ alignItems: 'center' }}>
                  <View style={[styles.step, { backgroundColor: done ? c.green : c.cardAlt }]}>
                    <Ionicons name={f.icon} size={16} color={done ? '#fff' : c.muted} />
                  </View>
                  {i < FLOW.length - 1 && <View style={[styles.line, { backgroundColor: i < current ? c.green : c.border }]} />}
                </View>
                <View style={{ flex: 1, paddingTop: 6 }}>
                  <Txt weight="700" style={{ color: done ? c.text : c.muted }}>{t(f.label)}</Txt>
                  {when && <Txt muted size={12}>{formatDateTime(when)}</Txt>}
                  {f.status === 'SHIPPED' && o.trackingNumber && done && <Txt size={12}>{t('order.tracking', { number: o.trackingNumber })}</Txt>}
                </View>
              </Row>
            )
          })}
        </Card>
      )}

      <SectionTitle title={t('order.items')} />
      {o.items.map((i) => (
        <Pressable key={`${i.slug}-${i.setNumber}`} onPress={() => i.setId && router.push(`/set/${i.slug}`)}>
          <Card style={{ flexDirection: 'row', gap: 12, padding: 10, alignItems: 'center' }}>
            <SetImage uri={i.imageUrl} style={{ width: 64, height: 64 }} padding={4} />
            <View style={{ flex: 1 }}>
              <Txt weight="700" numberOfLines={2}>{i.name}</Txt>
              <Txt muted size={12}>{i.setNumber} · {i.quantity} × {formatPrice(i.unitPrice)}</Txt>
            </View>
            <Txt weight="800">{formatPrice(i.unitPrice * i.quantity)}</Txt>
          </Card>
        </Pressable>
      ))}

      <Card style={{ gap: 8 }}>
        <Row style={{ justifyContent: 'space-between' }}><Txt muted>{t('cart.subtotal')}</Txt><Txt>{formatPrice(o.subtotal)}</Txt></Row>
        {o.discount > 0 && <Row style={{ justifyContent: 'space-between' }}><Txt muted>{t('cart.promo')} {o.promoCode}</Txt><Txt style={{ color: c.green }}>−{formatPrice(o.discount)}</Txt></Row>}
        {o.pointsDiscount > 0 && <Row style={{ justifyContent: 'space-between' }}><Txt muted>{t('checkout.pointsUsed', { count: o.pointsUsed })}</Txt><Txt style={{ color: c.green }}>−{formatPrice(o.pointsDiscount)}</Txt></Row>}
        <Row style={{ justifyContent: 'space-between' }}><Txt muted>{t('cart.shipping')}</Txt><Txt>{o.shipping === 0 ? t('cart.free') : formatPrice(o.shipping)}</Txt></Row>
        <Row style={{ justifyContent: 'space-between' }}><Txt weight="900" size={17}>{t('cart.total')}</Txt><Txt weight="900" size={17}>{formatPrice(o.total)}</Txt></Row>
      </Card>

      <Card style={{ gap: 4 }}>
        <Txt weight="700">{t('order.deliverTo')}</Txt>
        <Txt>{o.fullName}, {o.phone}</Txt>
        <Txt muted>{o.street}, {o.postalCode} {o.city}, {o.country}</Txt>
        {o.paymentLast4 && <Txt muted size={13}>{t('order.paidWithCard', { last4: o.paymentLast4 })}</Txt>}
      </Card>

      <Button variant="secondary" icon="refresh-outline" title={t('order.buyAgain')} onPress={() => reorder(o).catch((e) => toast(errorText(e), 'error'))} />
      {o.cancellable && <Button variant="ghost" icon="close-circle-outline" title={t('order.cancel')} loading={cancel.isPending} onPress={confirmCancel} />}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  hero: { borderRadius: 24, padding: 20, gap: 6 },
  step: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  line: { width: 2, height: 26, marginVertical: 2 },
})
