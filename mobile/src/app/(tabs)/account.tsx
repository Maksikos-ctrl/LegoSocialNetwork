import { Alert, Pressable, RefreshControl, ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { Order } from '../../lib/types'
import { useRefreshMe } from '../../lib/queries'
import { formatDate, formatNumber, formatPrice } from '../../lib/format'
import { useColors } from '../../theme'
import { useAuth } from '../../store/auth'
import { useWishlist } from '../../store/wishlist'
import { useLang, LANGS, useT } from '../../i18n'
import { Avatar } from '../../components/Avatar'
import { StatusBadge } from '../../components/OrderStatus'
import { Button, Card, Empty, ListItem, Row, SectionTitle, Txt } from '../../components/ui'

export default function Account() {
  const c = useColors()
  const t = useT()
  const qc = useQueryClient()
  const { user, token, logout } = useAuth()
  const lang = useLang((s) => s.lang)
  const refreshMe = useRefreshMe()
  const orders = useQuery({ queryKey: ['orders', token], queryFn: () => api<Order[]>('/orders'), enabled: !!token })

  const settings = (
    <Card style={{ paddingVertical: 4 }}>
      <ListItem icon="language-outline" label={t('settings.language')} value={LANGS.find((l) => l.code === lang)?.native} onPress={() => router.push('/settings')} />
      <ListItem icon="contrast-outline" label={t('settings.theme')} onPress={() => router.push('/settings')} />
    </Card>
  )

  if (!user || !token) {
    return (
      <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Empty
          icon="person-outline"
          title={t('account.guestTitle')}
          text={t('account.guestText')}
          action={<Button title={t('auth.login')} icon="log-in-outline" onPress={() => router.push('/auth')} style={{ marginTop: 8, alignSelf: 'stretch' }} />}
        />
        {settings}
      </ScrollView>
    )
  }

  const signOut = () =>
    Alert.alert(t('account.signOutTitle'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('account.signOut'),
        style: 'destructive',
        onPress: () => {
          logout()
          useWishlist.getState().reset()
          qc.clear()
        },
      },
    ])

  const list = orders.data ?? []

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={orders.isRefetching} onRefresh={() => { orders.refetch(); refreshMe() }} tintColor={c.text} />}
    >
      <Pressable onPress={() => router.push(`/collector/${user.handle}`)}>
        <Row gap={14}>
          <Avatar collector={{ name: `${user.firstName} ${user.lastName ?? ''}`, avatarColor: user.avatarColor }} size={64} />
          <View style={{ flex: 1 }}>
            <Txt size={22} weight="900">{user.firstName} {user.lastName ?? ''}</Txt>
            <Txt muted numberOfLines={1}>{user.email}</Txt>
            <Txt muted size={13}>@{user.handle}</Txt>
          </View>
          <Ionicons name="chevron-forward" size={20} color={c.muted} />
        </Row>
      </Pressable>

      <Pressable onPress={() => router.push('/points')}>
        <View style={{ backgroundColor: c.yellow, borderRadius: 20, padding: 18, gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt weight="700" style={{ color: c.ink }}>{t('points.balance')}</Txt>
            <Ionicons name="gift-outline" size={22} color={c.ink} />
          </Row>
          <Txt size={32} weight="900" style={{ color: c.ink }}>{formatNumber(user.points)}</Txt>
          <Txt size={13} style={{ color: c.ink }}>{t('points.worth', { value: formatPrice(user.points * 0.01) })}</Txt>
        </View>
      </Pressable>

      <SectionTitle title={t('account.orders')} />
      {orders.isLoading ? null : list.length === 0 ? (
        <Card><Txt muted>{t('account.noOrders')}</Txt></Card>
      ) : (
        list.map((o) => (
          <Pressable key={o.number} onPress={() => router.push(`/order/${o.number}`)}>
            <Card style={{ gap: 6 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt weight="800">№ {o.number}</Txt>
                <StatusBadge status={o.status} />
              </Row>
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt muted size={13}>{formatDate(o.createdAt)} · {t('account.itemsCount', { count: o.items.reduce((n, i) => n + i.quantity, 0) })}</Txt>
                <Txt weight="800">{formatPrice(o.total)}</Txt>
              </Row>
            </Card>
          </Pressable>
        ))
      )}

      <SectionTitle title={t('account.settings')} />
      <Card style={{ paddingVertical: 4 }}>
        <ListItem icon="create-outline" label={t('profile.edit')} onPress={() => router.push('/profile')} />
        <ListItem icon="people-outline" label={t('account.myPage')} onPress={() => router.push(`/collector/${user.handle}`)} />
        <ListItem icon="language-outline" label={t('settings.language')} value={LANGS.find((l) => l.code === lang)?.native} onPress={() => router.push('/settings')} />
        <ListItem icon="contrast-outline" label={t('settings.theme')} onPress={() => router.push('/settings')} />
        <ListItem icon="log-out-outline" label={t('account.signOut')} onPress={signOut} danger />
      </Card>
    </ScrollView>
  )
}
