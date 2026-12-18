import { useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { TopCollector } from '../../lib/types'
import { useColors } from '../../theme'
import { useAuth } from '../../store/auth'
import { useT } from '../../i18n'
import { Avatar } from '../../components/Avatar'
import { PostCard, useFeed } from '../../components/Post'
import { Empty, Segmented, Txt } from '../../components/ui'

export default function Community() {
  const c = useColors()
  const t = useT()
  const token = useAuth((s) => s.token)
  const [scope, setScope] = useState<'all' | 'following'>('all')
  const effective = token ? scope : 'all'
  const feed = useFeed({ scope: effective })
  const top = useQuery({ queryKey: ['top-collectors'], queryFn: () => api<TopCollector[]>('/collectors/top', { query: { limit: 10 } }) })
  const posts = feed.data?.pages.flatMap((p) => p.content) ?? []

  const header = (
    <View style={{ gap: 14, marginBottom: 4 }}>
      {(top.data?.length ?? 0) > 0 && (
        <View style={{ gap: 8 }}>
          <Txt weight="800" size={16}>{t('community.topCollectors')}</Txt>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
            {top.data!.map((tc) => (
              <Pressable key={tc.collector.handle} onPress={() => router.push(`/collector/${tc.collector.handle}`)} style={{ alignItems: 'center', width: 72, gap: 4 }}>
                <Avatar collector={tc.collector} size={56} />
                <Txt size={12} weight="600" numberOfLines={1}>{tc.collector.name.split(' ')[0]}</Txt>
                <Txt size={11} muted>{t('community.setsCount', { count: tc.sets })}</Txt>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
      {token && (
        <Segmented
          value={scope}
          onChange={setScope}
          options={[{ value: 'all', label: t('community.everyone') }, { value: 'following', label: t('community.following') }]}
        />
      )}
    </View>
  )

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <FlatList
        data={posts}
        keyExtractor={(p) => String(p.id)}
        renderItem={({ item }) => <PostCard post={item} />}
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 100 }}
        ListHeaderComponent={header}
        onEndReachedThreshold={0.5}
        onEndReached={() => feed.hasNextPage && !feed.isFetchingNextPage && feed.fetchNextPage()}
        refreshControl={<RefreshControl refreshing={feed.isRefetching && !feed.isFetchingNextPage} onRefresh={() => { feed.refetch(); top.refetch() }} tintColor={c.text} />}
        ListEmptyComponent={
          feed.isLoading ? <ActivityIndicator style={{ marginTop: 40 }} color={c.text} />
            : <Empty icon="images-outline" title={effective === 'following' ? t('community.emptyFollowing') : t('community.empty')} text={t('community.emptyHint')} />
        }
        ListFooterComponent={feed.isFetchingNextPage ? <ActivityIndicator style={{ margin: 20 }} color={c.text} /> : undefined}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('community.newPost')}
        onPress={() => router.push(token ? '/new-post' : '/auth')}
        style={({ pressed }) => [styles.fab, { backgroundColor: c.yellow, opacity: pressed ? 0.85 : 1 }]}
      >
        <Ionicons name="camera" size={26} color={c.ink} />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute', right: 20, bottom: 20, width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
})
