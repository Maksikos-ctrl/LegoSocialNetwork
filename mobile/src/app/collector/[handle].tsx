import { useState } from 'react'
import { FlatList, View, useWindowDimensions } from 'react-native'
import { Stack, router, useLocalSearchParams } from 'expo-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, errorText } from '../../lib/api'
import type { CollectorProfile, Post, SetCard } from '../../lib/types'
import { formatDate, formatNumber } from '../../lib/format'
import { useColors } from '../../theme'
import { useAuth } from '../../store/auth'
import { toast } from '../../store/toast'
import { useT } from '../../i18n'
import { Avatar } from '../../components/Avatar'
import { SetTile } from '../../components/SetTile'
import { PostCard, useFeed } from '../../components/Post'
import { Button, Empty, Loading, Row, Segmented, Txt } from '../../components/ui'

export default function CollectorScreen() {
  const { handle } = useLocalSearchParams<{ handle: string }>()
  const c = useColors()
  const t = useT()
  const qc = useQueryClient()
  const token = useAuth((s) => s.token)
  const { width } = useWindowDimensions()
  const tileWidth = (width - 32 - 12) / 2
  const [tab, setTab] = useState<'collection' | 'photos'>('collection')

  const profile = useQuery({ queryKey: ['collector', handle, token], queryFn: () => api<CollectorProfile>(`/collectors/${handle}`) })
  const collection = useQuery({
    queryKey: ['collector', handle, 'collection'],
    queryFn: () => api<{ sets: SetCard[]; pieces: number }>(`/collectors/${handle}/collection`),
  })
  const feed = useFeed({ author: handle })
  const follow = useMutation({
    mutationFn: (on: boolean) => api<{ followers: number; followedByMe: boolean }>(`/collectors/${handle}/follow`, { method: on ? 'POST' : 'DELETE' }),
    onSuccess: (r) => {
      qc.setQueryData<CollectorProfile>(['collector', handle, token], (p) => (p ? { ...p, followers: r.followers, followedByMe: r.followedByMe } : p))
      qc.invalidateQueries({ queryKey: ['feed'] })
    },
    onError: (e) => toast(errorText(e), 'error'),
  })

  if (profile.isLoading) return <Loading />
  const p = profile.data
  if (!p) return <View style={{ flex: 1, backgroundColor: c.bg }}><Empty icon="person-outline" title={t('collector.notFound')} /></View>

  const stats: [string, number][] = [
    [t('collector.sets'), p.sets], [t('collector.pieces'), p.pieces], [t('collector.followers'), p.followers], [t('collector.likes'), p.likes],
  ]

  const header = (
    <View style={{ gap: 14, marginBottom: 6 }}>
      <Row gap={14}>
        <Avatar collector={p.collector} size={72} />
        <View style={{ flex: 1 }}>
          <Txt size={22} weight="900">{p.collector.name}</Txt>
          <Txt muted>@{p.collector.handle} · {t('collector.since', { date: formatDate(p.joinedAt) })}</Txt>
        </View>
      </Row>
      {p.bio ? <Txt>{p.bio}</Txt> : null}
      <Row gap={8}>
        {stats.map(([label, value]) => (
          <View key={label} style={{ flex: 1, alignItems: 'center', backgroundColor: c.card, borderRadius: 14, paddingVertical: 10 }}>
            <Txt weight="900" size={17}>{formatNumber(value)}</Txt>
            <Txt muted size={11}>{label}</Txt>
          </View>
        ))}
      </Row>
      {p.me ? (
        <Button variant="secondary" icon="create-outline" title={t('profile.edit')} onPress={() => router.push('/profile')} />
      ) : (
        <Button
          variant={p.followedByMe ? 'ghost' : 'primary'}
          icon={p.followedByMe ? 'checkmark' : 'person-add-outline'}
          title={p.followedByMe ? t('collector.unfollow') : t('collector.follow')}
          loading={follow.isPending}
          onPress={() => (token ? follow.mutate(!p.followedByMe) : router.push('/auth'))}
        />
      )}
      <Segmented
        value={tab}
        onChange={setTab}
        options={[{ value: 'collection', label: t('collector.collection') }, { value: 'photos', label: t('collector.photos') }]}
      />
    </View>
  )

  const title = <Stack.Screen options={{ title: `@${p.collector.handle}` }} />

  if (tab === 'collection') {
    return (
      <>
        {title}
        <FlatList<SetCard>
          key="collection"
          style={{ backgroundColor: c.bg }}
          data={collection.data?.sets ?? []}
          numColumns={2}
          keyExtractor={(s) => String(s.id)}
          renderItem={({ item }) => <SetTile set={item} width={tileWidth} />}
          columnWrapperStyle={{ gap: 12 }}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          ListHeaderComponent={header}
          ListEmptyComponent={collection.isLoading ? undefined : <Txt muted>{p.me ? t('collector.noSetsMe') : t('collector.noSets')}</Txt>}
        />
      </>
    )
  }

  const posts = feed.data?.pages.flatMap((pg) => pg.content) ?? []
  return (
    <>
      {title}
      <FlatList<Post>
        key="photos"
        style={{ backgroundColor: c.bg }}
        data={posts}
        keyExtractor={(x) => String(x.id)}
        renderItem={({ item }) => <PostCard post={item} />}
        contentContainerStyle={{ padding: 16, gap: 14 }}
        ListHeaderComponent={header}
        onEndReached={() => feed.hasNextPage && !feed.isFetchingNextPage && feed.fetchNextPage()}
        ListEmptyComponent={feed.isLoading ? undefined : <Txt muted>{p.me ? t('collector.noPostsMe') : t('collector.noPosts')}</Txt>}
      />
    </>
  )
}
