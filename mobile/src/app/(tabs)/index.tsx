import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { Page, SetCard, Suggestions } from '../../lib/types'
import { useFeatured, useThemes } from '../../lib/queries'
import { useColors } from '../../theme'
import { useT, type MessageKey } from '../../i18n'
import { SetTile } from '../../components/SetTile'
import { SetImage } from '../../components/SetImage'
import { Price } from '../../components/Price'
import { Avatar } from '../../components/Avatar'
import { Chip, Empty, Row, Txt } from '../../components/ui'

const SORTS: { id: string; label: MessageKey }[] = [
  { id: 'popular', label: 'sort.popular' },
  { id: 'newest', label: 'sort.newest' },
  { id: 'price-asc', label: 'sort.priceAsc' },
  { id: 'price-desc', label: 'sort.priceDesc' },
  { id: 'rating', label: 'sort.rating' },
  { id: 'pieces', label: 'sort.pieces' },
]

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}

export default function Shop() {
  const c = useColors()
  const t = useT()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const columns = width >= 700 ? 3 : 2
  const tileWidth = (width - 16 * 2 - 12 * (columns - 1)) / columns

  const [query, setQuery] = useState('')
  const q = useDebounced(query.trim())
  const [theme, setTheme] = useState<string | null>(null)
  const [sort, setSort] = useState('popular')
  const [onSale, setOnSale] = useState(false)
  const [inStock, setInStock] = useState(false)

  const themes = useThemes()
  const featured = useFeatured(8)
  const filters = useMemo(
    () => ({ q, theme: theme ?? undefined, sort, onSale: onSale || undefined, inStock: inStock || undefined }),
    [q, theme, sort, onSale, inStock],
  )
  const sets = useInfiniteQuery({
    queryKey: ['sets', filters],
    queryFn: ({ pageParam }) => api<Page<SetCard>>('/sets', { query: { ...filters, page: pageParam, size: 12 } }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.last ? undefined : last.page + 1),
  })
  const suggest = useQuery({
    queryKey: ['suggest', q],
    queryFn: ({ signal }) => api<Suggestions>('/search/suggest', { query: { q }, signal }),
    enabled: q.length >= 2,
  })

  const items = sets.data?.pages.flatMap((p) => p.content) ?? []
  const total = sets.data?.pages[0]?.totalElements ?? 0
  const browsing = !q && !theme && !onSale && !inStock

  const header = (
    <View style={{ gap: 14, paddingBottom: 12 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={10}>
          <View style={[styles.logo, { backgroundColor: c.yellow }]}>
            <View style={[styles.stud, { left: 7 }]} />
            <View style={[styles.stud, { right: 7 }]} />
          </View>
          <Txt size={24} weight="900" style={{ letterSpacing: -0.6 }}>BrickHouse</Txt>
        </Row>
      </Row>

      <View style={[styles.search, { backgroundColor: c.card, borderColor: c.border }]}>
        <Ionicons name="search" size={18} color={c.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('shop.searchPlaceholder')}
          placeholderTextColor={c.muted}
          returnKeyType="search"
          autoCorrect={false}
          style={{ flex: 1, color: c.text, fontSize: 16, height: 46 }}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel={t('common.clear')}>
            <Ionicons name="close-circle" size={18} color={c.muted} />
          </Pressable>
        ) : null}
      </View>

      {q.length >= 2 && (suggest.data?.collectors.length ?? 0) > 0 && (
        <View style={{ gap: 8 }}>
          <Txt size={13} weight="700" muted>{t('shop.collectors')}</Txt>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {suggest.data!.collectors.map((col) => (
              <Pressable key={col.handle} onPress={() => router.push(`/collector/${col.handle}`)} style={[styles.person, { backgroundColor: c.card, borderColor: c.border }]}>
                <Avatar collector={col} size={28} />
                <Txt weight="600" size={14}>{col.name}</Txt>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {browsing && (featured.data?.length ?? 0) > 0 && (
        <View style={{ gap: 10 }}>
          <Txt size={18} weight="800">{t('shop.featured')}</Txt>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {featured.data!.map((s) => (
              <Pressable key={s.id} onPress={() => router.push(`/set/${s.slug}`)} style={[styles.featured, { backgroundColor: s.theme.color }]}>
                <SetImage uri={s.imageUrl} style={{ height: 130 }} />
                <Txt size={11} weight="700" style={{ color: '#fff', opacity: 0.9 }}>{s.theme.name}</Txt>
                <Txt weight="800" numberOfLines={1} style={{ color: '#fff' }}>{s.name}</Txt>
                <View style={styles.featuredPrice}><Price price={s.price} oldPrice={s.oldPrice} size={14} color={c.ink} /></View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip label={t('shop.allThemes')} active={!theme} onPress={() => setTheme(null)} />
        {themes.data?.map((th) => (
          <Chip key={th.slug} label={th.name} color={th.color} active={theme === th.slug} onPress={() => setTheme(theme === th.slug ? null : th.slug)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip label={t('shop.onSale')} active={onSale} onPress={() => setOnSale(!onSale)} />
        <Chip label={t('shop.inStock')} active={inStock} onPress={() => setInStock(!inStock)} />
        {SORTS.map((s) => (
          <Chip key={s.id} label={t(s.label)} active={sort === s.id} onPress={() => setSort(s.id)} />
        ))}
      </ScrollView>
      {!sets.isLoading && <Txt size={13} muted>{t('shop.found', { count: total })}</Txt>}
    </View>
  )

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <FlatList
        key={columns}
        data={items}
        numColumns={columns}
        keyExtractor={(s) => String(s.id)}
        renderItem={({ item }) => <SetTile set={item} width={tileWidth} />}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, gap: 12 }}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onEndReachedThreshold={0.6}
        onEndReached={() => sets.hasNextPage && !sets.isFetchingNextPage && sets.fetchNextPage()}
        refreshControl={<RefreshControl refreshing={sets.isRefetching && !sets.isFetchingNextPage} onRefresh={() => { sets.refetch(); featured.refetch() }} tintColor={c.text} />}
        ListEmptyComponent={
          sets.isLoading ? <ActivityIndicator style={{ marginTop: 40 }} color={c.text} />
            : sets.isError ? <Empty icon="cloud-offline-outline" title={t('common.offlineTitle')} text={t('common.offline')} />
            : <Empty icon="search" title={t('shop.nothingFound')} text={t('shop.nothingFoundHint')} />
        }
        ListFooterComponent={sets.isFetchingNextPage ? <ActivityIndicator style={{ margin: 20 }} color={c.text} /> : undefined}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  logo: { width: 36, height: 28, borderRadius: 6, marginTop: 6 },
  stud: { position: 'absolute', top: -6, width: 10, height: 7, borderRadius: 3, backgroundColor: '#ffd500' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth },
  featured: { width: 200, borderRadius: 20, padding: 10, gap: 4 },
  featuredPrice: { backgroundColor: '#fff', alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, marginTop: 4 },
})
