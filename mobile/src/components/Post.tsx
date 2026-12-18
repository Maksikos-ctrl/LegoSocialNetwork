import { useState } from 'react'
import { Alert, Pressable, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { Image } from 'expo-image'
import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, errorText, fileUrl } from '../lib/api'
import type { Page, Post } from '../lib/types'
import { formatDate } from '../lib/format'
import { useAuth } from '../store/auth'
import { toast } from '../store/toast'
import { useColors } from '../theme'
import { useT } from '../i18n'
import { Avatar } from './Avatar'
import { Row, Txt } from './ui'

export type FeedFilter = { scope?: 'all' | 'following'; set?: string; author?: string }

export function useFeed(filter: FeedFilter, size = 12) {
  const token = useAuth((s) => s.token)
  return useInfiniteQuery({
    queryKey: ['feed', filter.scope ?? 'all', filter.set ?? '', filter.author ?? '', token],
    queryFn: ({ pageParam }) => api<Page<Post>>('/community/feed', { query: { ...filter, page: pageParam, size } }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.last ? undefined : last.page + 1),
  })
}

export function PostCard({ post }: { post: Post }) {
  const c = useColors()
  const t = useT()
  const qc = useQueryClient()
  const token = useAuth((s) => s.token)
  const [liked, setLiked] = useState(post.likedByMe)
  const [likes, setLikes] = useState(post.likeCount)

  const like = async () => {
    if (!token) {
      router.push('/auth')
      return
    }
    const next = !liked
    setLiked(next)
    setLikes((n) => n + (next ? 1 : -1))
    if (next) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined)
    try {
      const r = await api<{ likeCount: number; likedByMe: boolean }>(`/posts/${post.id}/like`, { method: next ? 'POST' : 'DELETE' })
      setLiked(r.likedByMe)
      setLikes(r.likeCount)
    } catch (e) {
      setLiked(!next)
      setLikes((n) => n + (next ? -1 : 1))
      toast(errorText(e), 'error')
    }
  }

  const remove = useMutation({
    mutationFn: () => api(`/posts/${post.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast(t('community.deleted'))
      qc.invalidateQueries({ queryKey: ['feed'] })
      qc.invalidateQueries({ queryKey: ['collector'] })
    },
    onError: (e) => toast(errorText(e), 'error'),
  })

  const confirmDelete = () =>
    Alert.alert(t('community.deleteTitle'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => remove.mutate() },
    ])

  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
      <Pressable onPress={() => router.push(`/collector/${post.author.handle}`)} style={styles.head}>
        <Avatar collector={post.author} size={34} />
        <View style={{ flex: 1 }}>
          <Txt weight="700" size={14}>{post.author.name}</Txt>
          <Txt muted size={12}>@{post.author.handle} · {formatDate(post.createdAt)}</Txt>
        </View>
        {post.mine && (
          <Pressable onPress={confirmDelete} hitSlop={8} accessibilityLabel={t('common.delete')}>
            <Ionicons name="trash-outline" size={18} color={c.muted} />
          </Pressable>
        )}
      </Pressable>
      <Pressable onLongPress={like} delayLongPress={250}>
        <Image source={{ uri: fileUrl(post.image) }} contentFit="cover" transition={200} style={{ width: '100%', aspectRatio: 1, backgroundColor: c.cardAlt }} />
      </Pressable>
      <View style={{ padding: 12, gap: 6 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pressable onPress={like} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityLabel={t('community.like')}>
            <Ionicons name={liked ? 'heart' : 'heart-outline'} size={22} color={liked ? c.red : c.text} />
            <Txt weight="700">{likes}</Txt>
          </Pressable>
          {post.set && (
            <Pressable onPress={() => router.push(`/set/${post.set!.slug}`)} style={[styles.setLink, { backgroundColor: c.cardAlt }]}>
              <Ionicons name="cube-outline" size={14} color={c.text} />
              <Txt size={12} weight="600" numberOfLines={1} style={{ maxWidth: 180 }}>{post.set.setNumber} {post.set.name}</Txt>
            </Pressable>
          )}
        </Row>
        {post.caption ? <Txt size={14}>{post.caption}</Txt> : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  setLink: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
})
