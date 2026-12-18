import { useEffect, useState } from 'react'
import { Pressable, ScrollView, Share, StyleSheet, View, useWindowDimensions } from 'react-native'
import { Stack, router, useLocalSearchParams } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { api, errorText } from '../../lib/api'
import type { Page, Review, SetCard } from '../../lib/types'
import { useOwned, useRefreshMe, useSet } from '../../lib/queries'
import { formatDate, formatNumber, formatPrice } from '../../lib/format'
import { useColors } from '../../theme'
import { useCart } from '../../store/cart'
import { useWishlist } from '../../store/wishlist'
import { useAuth } from '../../store/auth'
import { toast } from '../../store/toast'
import { useT, type MessageKey } from '../../i18n'
import { SetImage } from '../../components/SetImage'
import { SetTile } from '../../components/SetTile'
import { Price } from '../../components/Price'
import { PostCard, useFeed } from '../../components/Post'
import { Badge, Button, Card, Empty, Field, IconButton, Loading, Row, SectionTitle, Stars, Stepper, Txt } from '../../components/ui'

export default function SetPage() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const c = useColors()
  const t = useT()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const { data, isLoading, isError, refetch } = useSet(slug)
  const add = useCart((s) => s.add)
  const inCart = useCart((s) => s.items.find((i) => i.id === data?.set.id)?.quantity ?? 0)
  const saved = useWishlist((s) => s.items.some((i) => i.id === data?.set.id))
  const toggleWish = useWishlist((s) => s.toggle)
  const [qty, setQty] = useState(1)

  useEffect(() => setQty(1), [slug])

  if (isLoading) return <Loading />
  if (isError || !data) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <Empty icon="sad-outline" title={t('set.notFound')} action={<Button title={t('common.retry')} onPress={() => refetch()} />} />
      </View>
    )
  }

  const { set, description, related } = data
  const soldOut = set.stock <= 0
  const maxQty = Math.max(1, Math.min(20, set.stock) - inCart)

  const addToCart = () => {
    add(set, qty)
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined)
    toast(t('cart.added', { name: set.name }))
  }

  const share = () =>
    Share.share({ message: t('set.shareText', { name: set.name, number: set.setNumber, price: formatPrice(set.price) }) }).catch(() => undefined)

  const stats: { icon: keyof typeof Ionicons.glyphMap; label: MessageKey; value: string }[] = [
    { icon: 'cube-outline', label: 'set.pieces', value: formatNumber(set.pieces) },
    { icon: 'happy-outline', label: 'set.minifigs', value: String(set.minifigs) },
    { icon: 'person-outline', label: 'set.age', value: `${set.ageMin}+` },
    { icon: 'calendar-outline', label: 'set.year', value: String(set.releaseYear) },
  ]

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen
        options={{
          title: set.setNumber,
          headerRight: () => (
            <Row gap={8}>
              <IconButton icon="share-outline" label={t('set.share')} onPress={share} size={19} />
              <IconButton
                icon={saved ? 'heart' : 'heart-outline'}
                color={saved ? c.red : undefined}
                label={t('wishlist.title')}
                size={19}
                onPress={() => { toggleWish(set); toast(saved ? t('wishlist.removed') : t('wishlist.added')) }}
              />
            </Row>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 120 + insets.bottom }}>
        <View>
          <SetImage uri={set.imageUrl} style={{ height: Math.min(width - 32, 420), borderRadius: 24 }} padding={24} />
          <Row gap={6} style={{ position: 'absolute', top: 12, left: 12 }}>
            {set.discountPercent > 0 && <Badge label={`-${set.discountPercent}%`} color={c.red} />}
            {set.isNew && <Badge label={t('set.new')} color={c.blue} />}
            {set.exclusive && <Badge label={t('set.exclusive')} color={c.yellow} textColor={c.ink} />}
          </Row>
        </View>

        <View style={{ gap: 6 }}>
          <Row gap={6}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: set.theme.color }} />
            <Txt muted size={13} weight="600">{set.theme.name} · {set.setNumber}</Txt>
          </Row>
          <Txt size={26} weight="900" style={{ letterSpacing: -0.5 }}>{set.name}</Txt>
          <Row>
            <Stars value={set.rating} />
            <Txt muted size={13}>{set.reviewCount ? `${set.rating.toFixed(1)} · ${t('set.reviewsCount', { count: set.reviewCount })}` : t('set.noReviews')}</Txt>
          </Row>
        </View>

        <Row style={{ justifyContent: 'space-between' }}>
          <Price price={set.price} oldPrice={set.oldPrice} size={26} />
          <Txt size={13} weight="600" style={{ color: soldOut ? c.red : set.stock < 5 ? '#d97706' : c.green }}>
            {soldOut ? t('set.soldOut') : set.stock < 5 ? t('set.lowStock', { count: set.stock }) : t('set.inStock')}
          </Txt>
        </Row>

        <Row gap={8}>
          {stats.map((s) => (
            <Card key={s.label} style={{ flex: 1, alignItems: 'center', gap: 4, padding: 12 }}>
              <Ionicons name={s.icon} size={20} color={c.text} />
              <Txt weight="800">{s.value}</Txt>
              <Txt muted size={11} numberOfLines={1}>{t(s.label)}</Txt>
            </Card>
          ))}
        </Row>

        <OwnToggle setId={set.id} />

        {description ? (
          <View style={{ gap: 8 }}>
            <SectionTitle title={t('set.about')} />
            <Txt style={{ lineHeight: 22 }}>{description}</Txt>
          </View>
        ) : null}

        <BuildPhotos set={set} />
        <Reviews slug={set.slug} />

        {related.length > 0 && (
          <View style={{ gap: 10 }}>
            <SectionTitle title={t('set.related')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
              {related.map((r) => <SetTile key={r.id} set={r} width={170} />)}
            </ScrollView>
          </View>
        )}
      </ScrollView>

      <View style={[styles.buyBar, { paddingBottom: insets.bottom + 12, backgroundColor: c.card, borderColor: c.border }]}>
        {!soldOut && <Stepper value={Math.min(qty, maxQty)} max={maxQty} onChange={setQty} />}
        <Button
          style={{ flex: 1 }}
          variant="yellow"
          icon="bag-add-outline"
          title={soldOut ? t('set.soldOut') : inCart >= Math.min(20, set.stock) ? t('set.maxInCart') : t('set.addToCart')}
          disabled={soldOut || inCart >= Math.min(20, set.stock)}
          onPress={addToCart}
        />
      </View>
    </View>
  )
}

function OwnToggle({ setId }: { setId: number }) {
  const c = useColors()
  const t = useT()
  const qc = useQueryClient()
  const token = useAuth((s) => s.token)
  const owned = useOwned()
  const mine = owned.data?.includes(setId) ?? false
  const toggle = useMutation({
    mutationFn: (on: boolean) => api<number[]>(`/me/collection/${setId}`, { method: on ? 'PUT' : 'DELETE' }),
    onSuccess: (ids) => {
      qc.setQueryData(['collection', token], ids)
      qc.invalidateQueries({ queryKey: ['collector'] })
    },
    onError: (e) => toast(errorText(e), 'error'),
  })
  if (!token) return null
  return (
    <Pressable
      onPress={() => toggle.mutate(!mine)}
      style={[styles.own, { borderColor: mine ? c.green : c.border, backgroundColor: mine ? 'rgba(0,166,80,0.1)' : c.card }]}
    >
      <Ionicons name={mine ? 'checkmark-circle' : 'add-circle-outline'} size={22} color={mine ? c.green : c.text} />
      <View style={{ flex: 1 }}>
        <Txt weight="700">{mine ? t('set.inCollection') : t('set.iOwnThis')}</Txt>
        <Txt muted size={12}>{t('set.ownHint')}</Txt>
      </View>
    </Pressable>
  )
}

function BuildPhotos({ set }: { set: SetCard }) {
  const t = useT()
  const token = useAuth((s) => s.token)
  const feed = useFeed({ set: set.slug }, 6)
  const posts = feed.data?.pages.flatMap((p) => p.content) ?? []
  return (
    <View style={{ gap: 10 }}>
      <SectionTitle
        title={t('set.buildPhotos')}
        action={
          <Button small variant="secondary" icon="camera-outline" title={t('community.share')}
            onPress={() => (token ? router.push({ pathname: '/new-post', params: { setId: String(set.id), setName: set.name } }) : router.push('/auth'))} />
        }
      />
      {posts.length === 0 ? (
        <Txt muted>{t('set.noPhotos')}</Txt>
      ) : (
        posts.map((p) => <PostCard key={p.id} post={p} />)
      )}
    </View>
  )
}

function Reviews({ slug }: { slug: string }) {
  const c = useColors()
  const t = useT()
  const qc = useQueryClient()
  const token = useAuth((s) => s.token)
  const refreshMe = useRefreshMe()
  const [writing, setWriting] = useState(false)
  const [rating, setRating] = useState(5)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const reviews = useQuery({
    queryKey: ['reviews', slug],
    queryFn: () => api<Page<Review>>(`/sets/${slug}/reviews`, { query: { size: 20 } }),
  })
  const send = useMutation({
    mutationFn: () => api<Review>(`/sets/${slug}/reviews`, { method: 'POST', body: { rating, title, body } }),
    onSuccess: () => {
      setWriting(false); setTitle(''); setBody(''); setErrors({})
      qc.invalidateQueries({ queryKey: ['reviews', slug] })
      qc.invalidateQueries({ queryKey: ['set', slug] })
      refreshMe()
      toast(t('reviews.thanks'))
    },
    onError: (e) => {
      const fields = (e as { fields?: Record<string, string> }).fields ?? {}
      setErrors(fields)
      toast(errorText(e), 'error')
    },
  })
  const list = reviews.data?.content ?? []

  return (
    <View style={{ gap: 10 }}>
      <SectionTitle
        title={t('reviews.title')}
        action={!writing ? <Button small variant="secondary" icon="create-outline" title={t('reviews.write')} onPress={() => (token ? setWriting(true) : router.push('/auth'))} /> : undefined}
      />
      {writing && (
        <Card style={{ gap: 12 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt weight="700">{t('reviews.yourRating')}</Txt>
            <Stars value={rating} size={26} onChange={setRating} />
          </Row>
          <Field label={t('reviews.titleLabel')} value={title} onChangeText={setTitle} error={errors.title} maxLength={120} />
          <Field label={t('reviews.bodyLabel')} value={body} onChangeText={setBody} error={errors.body} multiline style={{ height: 110, paddingTop: 12, textAlignVertical: 'top' }} maxLength={2000} />
          <Txt muted size={12}>{t('reviews.bonusHint')}</Txt>
          <Row>
            <Button small variant="ghost" title={t('common.cancel')} onPress={() => setWriting(false)} />
            <Button small title={t('reviews.publish')} loading={send.isPending} onPress={() => send.mutate()} style={{ flex: 1 }} />
          </Row>
        </Card>
      )}
      {list.length === 0 && !writing ? <Txt muted>{t('reviews.none')}</Txt> : null}
      {list.map((r) => (
        <Card key={r.id} style={{ gap: 6 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Stars value={r.rating} />
            <Txt muted size={12}>{formatDate(r.createdAt)}</Txt>
          </Row>
          <Txt weight="800">{r.title}</Txt>
          <Txt style={{ lineHeight: 21 }}>{r.body}</Txt>
          <Txt muted size={12} style={{ color: c.muted }}>— {r.author}</Txt>
        </Card>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  buyBar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  own: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1 },
})
