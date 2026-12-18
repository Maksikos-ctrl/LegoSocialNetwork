import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { Quote } from '../../lib/types'
import { formatPrice } from '../../lib/format'
import { useColors } from '../../theme'
import { useCart } from '../../store/cart'
import { useAuth } from '../../store/auth'
import { useT } from '../../i18n'
import { SetImage } from '../../components/SetImage'
import { Button, Card, Empty, Field, Row, Stepper, Txt } from '../../components/ui'
import { Totals } from '../../components/Totals'

export default function Cart() {
  const c = useColors()
  const t = useT()
  const { items, promoCode, setPromo, setQuantity, remove } = useCart()
  const token = useAuth((s) => s.token)
  const [promoInput, setPromoInput] = useState(promoCode)

  const lines = items.map((i) => ({ setId: i.id, quantity: i.quantity }))
  const quote = useQuery({
    queryKey: ['quote', lines, promoCode, 'courier', false, token],
    queryFn: () => api<Quote>('/cart/quote', { method: 'POST', body: { items: lines, promoCode, deliveryMethod: 'courier', usePoints: false } }),
    enabled: items.length > 0,
    placeholderData: (prev) => prev,
  })
  const q = quote.data

  if (items.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <Empty icon="bag-outline" title={t('cart.empty')} text={t('cart.emptyHint')} action={<Button title={t('cart.toShop')} onPress={() => router.navigate('/')} style={{ marginTop: 8 }} />} />
      </View>
    )
  }

  const promoError = promoCode && q && !q.promoCode ? t('cart.promoInvalid') : undefined
  const toFree = q && q.shipping > 0 ? q.freeShippingThreshold - (q.subtotal - q.discount) : 0

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
        {items.map((i) => {
          const ql = q?.items.find((l) => l.setId === i.id)
          const short = ql && ql.available < i.quantity
          return (
            <Card key={i.id} style={{ flexDirection: 'row', gap: 12, padding: 10 }}>
              <Pressable onPress={() => router.push(`/set/${i.slug}`)}>
                <SetImage uri={i.imageUrl} style={{ width: 86, height: 86 }} padding={6} />
              </Pressable>
              <View style={{ flex: 1, gap: 6 }}>
                <Row style={{ alignItems: 'flex-start' }}>
                  <Txt weight="700" numberOfLines={2} style={{ flex: 1 }}>{i.name}</Txt>
                  <Pressable onPress={() => remove(i.id)} hitSlop={8} accessibilityLabel={t('common.delete')}>
                    <Ionicons name="close" size={20} color={c.muted} />
                  </Pressable>
                </Row>
                <Txt muted size={12}>{i.setNumber}</Txt>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Stepper value={i.quantity} max={Math.min(20, i.stock)} onChange={(v) => setQuantity(i.id, v)} />
                  <Txt weight="800">{formatPrice((ql?.unitPrice ?? i.price) * i.quantity)}</Txt>
                </Row>
                {short && <Txt size={12} style={{ color: c.red }}>{t('cart.onlyAvailable', { count: ql!.available })}</Txt>}
              </View>
            </Card>
          )
        })}

        <Card style={{ gap: 10 }}>
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Field
                placeholder={t('cart.promoPlaceholder')}
                value={promoInput}
                onChangeText={setPromoInput}
                autoCapitalize="characters"
                autoCorrect={false}
                error={promoError}
                onSubmitEditing={() => setPromo(promoInput.trim().toUpperCase())}
              />
            </View>
            <Button title={t('cart.apply')} variant="secondary" onPress={() => setPromo(promoInput.trim().toUpperCase())} style={{ height: 50 }} />
          </Row>
          {q?.promoCode && <Txt size={13} style={{ color: c.green }}>{t('cart.promoApplied', { code: q.promoCode, percent: q.promoPercent ?? 0 })}</Txt>}
        </Card>

        {toFree > 0 && (
          <Row style={[styles.notice, { backgroundColor: c.cardAlt }]}>
            <Ionicons name="car-outline" size={18} color={c.text} />
            <Txt size={13} style={{ flex: 1 }}>{t('cart.toFreeShipping', { amount: formatPrice(toFree) })}</Txt>
          </Row>
        )}

        {q && <Card><Totals q={q} /></Card>}

        <Button
          variant="yellow"
          icon={token ? 'lock-closed-outline' : 'log-in-outline'}
          title={token ? t('cart.checkout') : t('cart.signInToCheckout')}
          onPress={() => (token ? router.push('/checkout') : router.push({ pathname: '/auth', params: { next: '/checkout' } }))}
        />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  notice: { padding: 12, borderRadius: 14 },
})
