import { Pressable, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import type { SetCard } from '../lib/types'
import { useColors } from '../theme'
import { useWishlist } from '../store/wishlist'
import { useCart } from '../store/cart'
import { toast } from '../store/toast'
import { useT } from '../i18n'
import { SetImage } from './SetImage'
import { Price } from './Price'
import { Badge, Row, Txt } from './ui'

export function SetTile({ set, width }: { set: SetCard; width: number }) {
  const c = useColors()
  const t = useT()
  const saved = useWishlist((s) => s.items.some((i) => i.id === set.id))
  const toggle = useWishlist((s) => s.toggle)
  const add = useCart((s) => s.add)
  const soldOut = set.stock <= 0

  const quickAdd = () => {
    add(set)
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined)
    toast(t('cart.added', { name: set.name }))
  }

  return (
    <Pressable
      onPress={() => router.push(`/set/${set.slug}`)}
      style={({ pressed }) => [styles.tile, { width, backgroundColor: c.card, borderColor: c.border, opacity: pressed ? 0.85 : 1 }]}
    >
      <View>
        <SetImage uri={set.imageUrl} style={{ height: width * 0.8, borderRadius: 12 }} />
        <View style={styles.badges}>
          {set.discountPercent > 0 && <Badge label={`-${set.discountPercent}%`} color={c.red} />}
          {set.isNew && <Badge label={t('set.new')} color={c.blue} />}
          {set.exclusive && <Badge label={t('set.exclusive')} color={c.yellow} textColor={c.ink} />}
        </View>
        <Pressable
          onPress={() => { toggle(set); toast(saved ? t('wishlist.removed') : t('wishlist.added')) }}
          hitSlop={8}
          accessibilityLabel={t('wishlist.title')}
          style={styles.heart}
        >
          <Ionicons name={saved ? 'heart' : 'heart-outline'} size={20} color={saved ? c.red : c.ink} />
        </Pressable>
      </View>
      <View style={{ padding: 10, gap: 4, flex: 1 }}>
        <Row gap={6}>
          <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: set.theme.color }} />
          <Txt size={11} muted numberOfLines={1} style={{ flex: 1 }}>{set.theme.name} · {set.setNumber}</Txt>
        </Row>
        <Txt weight="700" size={14} numberOfLines={2} style={{ minHeight: 36 }}>{set.name}</Txt>
        <Row style={{ justifyContent: 'space-between', marginTop: 'auto' }}>
          <View style={{ flex: 1 }}>
            <Price price={set.price} oldPrice={set.oldPrice} size={15} />
          </View>
          <Pressable
            disabled={soldOut}
            onPress={quickAdd}
            hitSlop={6}
            accessibilityLabel={t('set.addToCart')}
            style={[styles.add, { backgroundColor: soldOut ? c.cardAlt : c.yellow }]}
          >
            <Ionicons name={soldOut ? 'close' : 'add'} size={20} color={soldOut ? c.muted : c.ink} />
          </Pressable>
        </Row>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  tile: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 6, overflow: 'hidden' },
  badges: { position: 'absolute', top: 8, left: 8, gap: 4 },
  heart: { position: 'absolute', top: 6, right: 6, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  add: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
})
