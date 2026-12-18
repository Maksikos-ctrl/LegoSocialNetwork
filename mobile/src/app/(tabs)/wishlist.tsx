import { FlatList, Pressable, RefreshControl, View } from 'react-native'
import { router } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { SetCard, WishlistEntry } from '../../lib/types'
import { formatPrice } from '../../lib/format'
import { useColors } from '../../theme'
import { useWishlist } from '../../store/wishlist'
import { useCart } from '../../store/cart'
import { useAuth } from '../../store/auth'
import { toast } from '../../store/toast'
import { useT } from '../../i18n'
import { SetImage } from '../../components/SetImage'
import { Price } from '../../components/Price'
import { Button, Card, Empty, Row, ToggleRow, Txt } from '../../components/ui'

export default function Wishlist() {
  const c = useColors()
  const t = useT()
  const token = useAuth((s) => s.token)
  const { items, alerts, toggle, setAlerts, fromServer } = useWishlist()
  const add = useCart((s) => s.add)

  // fresh prices and stock: from the account when signed in, by ids for guests
  const fresh = useQuery({
    queryKey: ['wishlist-fresh', token],
    queryFn: async () => {
      if (token) {
        fromServer(await api<WishlistEntry[]>('/me/wishlist'))
        return true
      }
      const ids = useWishlist.getState().items.map((i) => i.id)
      if (!ids.length) return true
      const sets = await api<SetCard[]>('/sets/by-ids', { query: { ids: ids.join(',') } })
      useWishlist.setState((s) => ({ items: s.items.map((i) => sets.find((x) => x.id === i.id) ?? i) }))
      return true
    },
    staleTime: 60_000,
  })

  if (items.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <Empty icon="heart-outline" title={t('wishlist.empty')} text={t('wishlist.emptyHint')} action={<Button title={t('cart.toShop')} onPress={() => router.navigate('/')} style={{ marginTop: 8 }} />} />
      </View>
    )
  }

  return (
    <FlatList
      style={{ backgroundColor: c.bg }}
      data={items}
      keyExtractor={(s) => String(s.id)}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      refreshControl={<RefreshControl refreshing={fresh.isRefetching} onRefresh={() => { fresh.refetch() }} tintColor={c.text} />}
      ListHeaderComponent={!token ? (
        <Pressable onPress={() => router.push('/auth')} style={{ marginBottom: 4 }}>
          <Card style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: c.cardAlt }}>
            <Ionicons name="notifications-outline" size={20} color={c.text} />
            <Txt size={13} style={{ flex: 1 }}>{t('wishlist.signInForAlerts')}</Txt>
            <Ionicons name="chevron-forward" size={18} color={c.muted} />
          </Card>
        </Pressable>
      ) : undefined}
      renderItem={({ item: s }) => {
        const a = alerts[s.id]
        const dropped = a?.priceWhenAdded != null && s.price < a.priceWhenAdded
        return (
          <Card style={{ gap: 10, padding: 10 }}>
            <Pressable onPress={() => router.push(`/set/${s.slug}`)} style={{ flexDirection: 'row', gap: 12 }}>
              <SetImage uri={s.imageUrl} style={{ width: 90, height: 90 }} padding={6} />
              <View style={{ flex: 1, gap: 4 }}>
                <Txt muted size={12}>{s.theme.name} · {s.setNumber}</Txt>
                <Txt weight="700" numberOfLines={2}>{s.name}</Txt>
                <Price price={s.price} oldPrice={s.oldPrice} />
                {dropped && (
                  <Row gap={4}>
                    <Ionicons name="trending-down" size={14} color={c.green} />
                    <Txt size={12} weight="700" style={{ color: c.green }}>{t('wishlist.priceDropped', { amount: formatPrice(a!.priceWhenAdded! - s.price) })}</Txt>
                  </Row>
                )}
                {s.stock <= 0 && <Txt size={12} weight="700" style={{ color: c.red }}>{t('set.soldOut')}</Txt>}
              </View>
            </Pressable>
            {token && (
              <View style={{ paddingHorizontal: 4 }}>
                <ToggleRow label={t('wishlist.notifyPrice')} value={a?.notifyPrice ?? true} onChange={(v) => setAlerts(s.id, { notifyPrice: v })} />
                {s.stock <= 0 && <ToggleRow label={t('wishlist.notifyStock')} value={a?.notifyStock ?? true} onChange={(v) => setAlerts(s.id, { notifyStock: v })} />}
              </View>
            )}
            <Row>
              <Button small variant="ghost" icon="trash-outline" title={t('common.delete')} onPress={() => { toggle(s); toast(t('wishlist.removed')) }} />
              <Button
                small
                variant="yellow"
                icon="bag-add-outline"
                title={t('set.addToCart')}
                disabled={s.stock <= 0}
                onPress={() => { add(s); toast(t('cart.added', { name: s.name })) }}
                style={{ flex: 1 }}
              />
            </Row>
          </Card>
        )
      }}
    />
  )
}
