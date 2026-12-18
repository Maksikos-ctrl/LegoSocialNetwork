import { useEffect, useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Redirect, router } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import * as WebBrowser from 'expo-web-browser'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError, errorText } from '../lib/api'
import type { Address, CheckoutResult, Quote } from '../lib/types'
import { useRefreshMe, useShopConfig } from '../lib/queries'
import { formatNumber, formatPrice } from '../lib/format'
import { useColors } from '../theme'
import { useCart } from '../store/cart'
import { useAuth } from '../store/auth'
import { toast } from '../store/toast'
import { useT, type MessageKey } from '../i18n'
import { Totals } from '../components/Totals'
import { Button, Card, Chip, Field, Row, SectionTitle, ToggleRow, Txt, type IconName } from '../components/ui'

const DELIVERY: { id: string; label: MessageKey; note: MessageKey; icon: IconName }[] = [
  { id: 'courier', label: 'checkout.courier', note: 'checkout.courierNote', icon: 'car-outline' },
  { id: 'express', label: 'checkout.express', note: 'checkout.expressNote', icon: 'flash-outline' },
  { id: 'pickup', label: 'checkout.pickup', note: 'checkout.pickupNote', icon: 'storefront-outline' },
]

type AddressForm = { fullName: string; phone: string; country: string; city: string; street: string; postalCode: string }

export default function Checkout() {
  const c = useColors()
  const t = useT()
  const qc = useQueryClient()
  const { items, promoCode, clear } = useCart()
  const user = useAuth((s) => s.user)
  const refreshMe = useRefreshMe()
  const config = useShopConfig().data
  const stripe = config?.stripeEnabled ?? false
  const placed = useRef(false)

  const [addr, setAddr] = useState<AddressForm>({
    fullName: user ? `${user.firstName} ${user.lastName ?? ''}`.trim() : '',
    phone: '', country: t('checkout.defaultCountry'), city: '', street: '', postalCode: '',
  })
  const [delivery, setDelivery] = useState('courier')
  const [card, setCard] = useState('')
  const [usePoints, setUsePoints] = useState(false)
  const [saveAddress, setSaveAddress] = useState(true)
  const [addressId, setAddressId] = useState<number | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const addresses = useQuery({ queryKey: ['addresses'], queryFn: () => api<Address[]>('/me/addresses'), enabled: !!user })
  const pick = (a: Address) => {
    setAddressId(a.id)
    setAddr({ fullName: a.fullName, phone: a.phone, country: a.country, city: a.city, street: a.street, postalCode: a.postalCode })
  }
  const prefilled = useRef(false)
  useEffect(() => {
    const list = addresses.data
    if (prefilled.current || !list) return
    prefilled.current = true
    if (list.length) {
      pick(list.find((a) => a.preferred) ?? list[0])
      setSaveAddress(false)
    }
  }, [addresses.data])

  const lines = items.map((i) => ({ setId: i.id, quantity: i.quantity }))
  const quote = useQuery({
    queryKey: ['quote', lines, promoCode, delivery, usePoints, user?.id],
    queryFn: () => api<Quote>('/cart/quote', { method: 'POST', body: { items: lines, promoCode, deliveryMethod: delivery, usePoints } }),
    enabled: items.length > 0,
    placeholderData: (prev) => prev,
  })
  const q = quote.data

  const order = useMutation({
    mutationFn: () =>
      api<CheckoutResult>('/orders', {
        method: 'POST',
        body: {
          items: lines, promoCode: promoCode || null, ...addr, deliveryMethod: delivery,
          cardNumber: stripe ? null : card, usePoints, saveAddress: saveAddress && !addressId,
        },
      }),
    onSuccess: async ({ order: o, paymentUrl }) => {
      placed.current = true
      clear()
      for (const key of ['orders', 'sets', 'addresses', 'collection']) qc.invalidateQueries({ queryKey: [key] })
      refreshMe()
      router.replace({ pathname: '/order/[number]', params: { number: o.number, new: '1' } })
      if (paymentUrl) await WebBrowser.openBrowserAsync(paymentUrl).catch(() => undefined)
    },
    onError: (e) => {
      if (e instanceof ApiError) setErrors(e.fields)
      toast(errorText(e), 'error')
    },
  })

  if (!user) return <Redirect href={{ pathname: '/auth', params: { next: '/checkout' } }} />
  if (items.length === 0 && !placed.current) return <Redirect href="/cart" />

  const input = (key: keyof AddressForm, label: MessageKey, extra: object = {}) => (
    <Field
      label={t(label)}
      value={addr[key]}
      error={errors[key]}
      onChangeText={(v) => { setAddressId(null); setAddr({ ...addr, [key]: v }) }}
      {...extra}
    />
  )

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <SectionTitle title={t('checkout.address')} />
        {(addresses.data?.length ?? 0) > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {addresses.data!.map((a) => (
              <Chip key={a.id} label={a.label || a.city} active={addressId === a.id} onPress={() => pick(a)} />
            ))}
          </ScrollView>
        )}
        <Card style={{ gap: 12 }}>
          {input('fullName', 'checkout.fullName', { autoComplete: 'name' })}
          {input('phone', 'checkout.phone', { keyboardType: 'phone-pad', autoComplete: 'tel' })}
          {input('street', 'checkout.street', { autoComplete: 'street-address' })}
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>{input('postalCode', 'checkout.postalCode', { autoComplete: 'postal-code' })}</View>
            <View style={{ flex: 1.4 }}>{input('city', 'checkout.city')}</View>
          </Row>
          {input('country', 'checkout.country', { autoComplete: 'country' })}
          {!addressId && <ToggleRow label={t('checkout.saveAddress')} value={saveAddress} onChange={setSaveAddress} />}
        </Card>

        <SectionTitle title={t('checkout.delivery')} />
        <View style={{ gap: 8 }}>
          {DELIVERY.map((d) => {
            const active = d.id === delivery
            const cost = d.id === 'pickup' ? 0 : d.id === 'express' ? config?.expressCost : config?.shippingCost
            return (
              <Pressable key={d.id} onPress={() => setDelivery(d.id)} style={[styles.option, { backgroundColor: c.card, borderColor: active ? c.primary : c.border, borderWidth: active ? 2 : 1 }]}>
                <Ionicons name={d.icon} size={22} color={c.text} />
                <View style={{ flex: 1 }}>
                  <Txt weight="700">{t(d.label)}</Txt>
                  <Txt muted size={12}>{t(d.note)}</Txt>
                </View>
                <Txt weight="700">{cost === 0 ? t('cart.free') : cost != null ? formatPrice(cost) : ''}</Txt>
              </Pressable>
            )
          })}
        </View>

        {(q?.pointsBalance ?? 0) > 0 && (
          <Card>
            <ToggleRow
              label={t('checkout.usePoints')}
              hint={t('checkout.pointsBalance', { points: formatNumber(q!.pointsBalance), value: formatPrice(q!.pointsBalance * (config?.loyalty.pointValue ?? 0.01)) })}
              value={usePoints}
              onChange={setUsePoints}
            />
          </Card>
        )}

        <SectionTitle title={t('checkout.payment')} />
        <Card style={{ gap: 10 }}>
          {stripe ? (
            <Row>
              <Ionicons name="lock-closed" size={18} color={c.green} />
              <Txt style={{ flex: 1 }}>{t('checkout.stripeNote')}</Txt>
            </Row>
          ) : (
            <>
              <Field
                label={t('checkout.cardNumber')}
                value={card}
                onChangeText={(v) => setCard(v.replace(/[^0-9]/g, '').slice(0, 19).replace(/(.{4})(?=.)/g, '$1 '))}
                keyboardType="number-pad"
                placeholder="4242 4242 4242 4242"
                error={errors.cardNumber}
              />
              <Txt muted size={12}>{t('checkout.demoCard')}</Txt>
            </>
          )}
        </Card>

        {q && <Card><Totals q={q} /></Card>}

        <Button
          variant="yellow"
          icon="lock-closed-outline"
          title={q ? t('checkout.placeOrder', { total: formatPrice(q.total) }) : t('checkout.placeOrderShort')}
          loading={order.isPending}
          disabled={!q}
          onPress={() => order.mutate()}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16 },
})
