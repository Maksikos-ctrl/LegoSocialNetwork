import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { Camera, Heart, ImagePlus, LoaderCircle, MessageSquare, Trash2, X } from 'lucide-react'
import clsx from 'clsx'
import { api, ApiError, fileUrl } from '../lib/api'
import type { Page, Post, SetCard } from '../lib/types'
import { formatDate } from '../lib/format'
import { useAuth } from '../store/auth'
import { useUi } from '../store/ui'
import { Avatar } from './Avatar'
import { SetImage } from './SetImage'
import { useT } from '../i18n'
import { Comments } from './Comments'

export type FeedFilter = { scope?: 'all' | 'following'; set?: string; author?: string }

export const feedKey = (f: FeedFilter) => ['feed', f.scope ?? 'all', f.set ?? '', f.author ?? '']

export function useFeed(filter: FeedFilter) {
  const token = useAuth((s) => s.token)
  return useInfiniteQuery({
    queryKey: [...feedKey(filter), token],
    queryFn: ({ pageParam }) => api<Page<Post>>('/community/feed', { query: { ...filter, page: pageParam, size: 12 } }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.last ? undefined : last.page + 1),
  })
}

/** Masonry-like grid of build photos with infinite scroll. */
export function PostGrid({ filter, empty }: { filter: FeedFilter; empty?: React.ReactNode }) {
  const feed = useFeed(filter)
  const sentinel = useRef<HTMLDivElement>(null)
  const posts = feed.data?.pages.flatMap((p) => p.content) ?? []

  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && feed.hasNextPage && !feed.isFetchingNextPage) feed.fetchNextPage()
    }, { rootMargin: '400px' })
    io.observe(el)
    return () => io.disconnect()
  }, [feed])

  if (feed.isLoading) {
    return <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">{[260, 340, 300].map((h, i) => <div key={i} className="skeleton mb-5" style={{ height: h }} />)}</div>
  }
  if (!posts.length) return <>{empty}</>
  return (
    <>
      <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
        <AnimatePresence>
          {posts.map((p, i) => <PostCard key={p.id} post={p} index={i} />)}
        </AnimatePresence>
      </div>
      <div ref={sentinel} className="h-10" />
      {feed.isFetchingNextPage && <LoaderCircle className="mx-auto animate-spin text-black/30" />}
    </>
  )
}

export function PostCard({ post, index = 0 }: { post: Post; index?: number }) {
  const t = useT()
  const token = useAuth((s) => s.token)
  const toast = useUi((s) => s.toast)
  const qc = useQueryClient()
  const [liked, setLiked] = useState(post.likedByMe)
  const [count, setCount] = useState(post.likeCount)
  const [burst, setBurst] = useState(0)
  const [showComments, setShowComments] = useState(false)

  const like = async () => {
    if (!token) { toast(t('community.signInToLike')); return }
    const next = !liked
    setLiked(next)
    setCount((c) => c + (next ? 1 : -1))
    if (next) setBurst((b) => b + 1)
    try {
      const r = await api<{ likeCount: number; likedByMe: boolean }>(`/posts/${post.id}/like`, { method: next ? 'POST' : 'DELETE' })
      setCount(r.likeCount)
    } catch {
      setLiked(!next)
      setCount((c) => c + (next ? -1 : 1))
    }
  }

  const remove = useMutation({
    mutationFn: () => api(`/posts/${post.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast(t('community.deleted'))
      qc.invalidateQueries({ queryKey: ['feed'] })
      qc.invalidateQueries({ queryKey: ['collector'] })
    },
  })

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.45, delay: (index % 6) * 0.05, ease: [0.22, 1, 0.36, 1] }}
      className="group mb-5 break-inside-avoid overflow-hidden rounded-[28px] bg-white ring-1 ring-black/5"
    >
      <div className="relative" onDoubleClick={() => !liked && like()}>
        <img src={fileUrl(post.image)} alt={post.caption ?? t('community.photoBy', { name: post.author.name })} loading="lazy" className="w-full object-cover" />
        <AnimatePresence>
          {burst > 0 && (
            <motion.span
              key={burst}
              initial={{ scale: 0, opacity: 1 }}
              animate={{ scale: [0, 1.4, 1.1], opacity: [1, 1, 0] }}
              transition={{ duration: 0.8 }}
              className="pointer-events-none absolute inset-0 grid place-items-center"
            >
              <Heart size={96} className="fill-brick-red text-brick-red drop-shadow-xl" />
            </motion.span>
          )}
        </AnimatePresence>
        {post.set && (
          <Link to={`/sets/${post.set.slug}`} className="absolute bottom-3 left-3 flex max-w-[85%] items-center gap-2 rounded-full bg-white/90 py-1 pl-1 pr-3 text-xs font-semibold shadow backdrop-blur transition hover:scale-[1.03]">
            <span className="size-7 shrink-0 rounded-full bg-[#f6f3ec] p-0.5"><SetImage src={post.set.imageUrl} alt="" className="h-full w-full" /></span>
            <span className="truncate">{post.set.name}</span>
          </Link>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-center gap-3">
          <Link to={`/u/${post.author.handle}`} className="flex min-w-0 flex-1 items-center gap-2.5">
            <Avatar collector={post.author} size={34} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{post.author.name}</span>
              <span className="block text-xs text-black/60">{formatDate(post.createdAt)}</span>
            </span>
          </Link>
          {post.mine && (
            <button onClick={() => remove.mutate()} className="grid size-9 place-items-center rounded-full text-black/60 transition hover:bg-black/5 hover:text-brick-red" aria-label={t('community.delete')} title={t('community.delete')}>
              <Trash2 size={16} />
            </button>
          )}
          <button onClick={() => setShowComments((v) => !v)} aria-expanded={showComments} className="flex items-center gap-1.5 rounded-full bg-black/5 px-3 py-1.5 text-sm font-semibold" aria-label={t('comments.title')}>
            <MessageSquare size={16} /><span className="tabular-nums">{post.commentCount ?? 0}</span>
          </button>
          <motion.button whileTap={{ scale: 0.8 }} onClick={like} className="flex items-center gap-1.5 rounded-full bg-black/5 px-3 py-1.5 text-sm font-semibold" aria-pressed={liked} aria-label={t('community.like')}>
            <motion.span key={String(liked)} initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 12 }}>
              <Heart size={16} className={clsx(liked && 'fill-brick-red text-brick-red')} />
            </motion.span>
            <span className="tabular-nums">{count}</span>
          </motion.button>
        </div>
        {post.caption && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-black/75">{post.caption}</p>}
        {showComments && <div className="mt-4 border-t border-black/5 pt-4"><Comments type="post" id={post.id} compact /></div>}
      </div>
    </motion.article>
  )
}

/** Dialog to share a build photo. */
export function Composer({ open, onClose, presetSet }: { open: boolean; onClose: () => void; presetSet?: Pick<SetCard, 'id' | 'name' | 'imageUrl'> }) {
  const t = useT()
  const toast = useUi((s) => s.toast)
  const qc = useQueryClient()
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [caption, setCaption] = useState('')
  const [dragging, setDragging] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!file) { setPreview(null); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  useEffect(() => {
    if (!open) { setFile(null); setCaption('') }
  }, [open])

  const pick = (f?: File | null) => {
    if (!f) return
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { toast(t('community.badType'), 'error'); return }
    if (f.size > 6_000_000) { toast(t('community.tooLarge'), 'error'); return }
    setFile(f)
  }

  const send = useMutation({
    mutationFn: () => {
      const form = new FormData()
      form.append('image', file!)
      if (caption.trim()) form.append('caption', caption.trim())
      if (presetSet) form.append('setId', String(presetSet.id))
      return api<Post>('/posts', { method: 'POST', form })
    },
    onSuccess: () => {
      toast(t('community.posted'))
      qc.invalidateQueries({ queryKey: ['feed'] })
      qc.invalidateQueries({ queryKey: ['collector'] })
      onClose()
    },
    onError: (e) => toast(e instanceof ApiError ? e.message : t('common.error'), 'error'),
  })

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.form
            role="dialog"
            aria-modal
            aria-label={t('community.share')}
            initial={{ y: 40, scale: 0.95, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 40, scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => { e.preventDefault(); if (file) send.mutate() }}
            className="w-full max-w-lg space-y-4 rounded-[32px] bg-paper p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">{t('community.share')}</h2>
              <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full hover:bg-black/5" aria-label={t('common.close')}><X size={18} /></button>
            </div>
            {presetSet && (
              <p className="flex items-center gap-2 rounded-2xl bg-white p-2 text-sm font-medium ring-1 ring-black/5">
                <span className="size-9 rounded-xl bg-[#f6f3ec] p-0.5"><SetImage src={presetSet.imageUrl} alt="" className="h-full w-full" /></span>
                {presetSet.name}
              </p>
            )}
            <button
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]) }}
              className={clsx('relative grid w-full place-items-center overflow-hidden rounded-3xl border-2 border-dashed transition', preview ? 'border-transparent' : 'aspect-[4/3]', dragging ? 'border-brick-blue bg-brick-blue/5' : 'border-black/15 hover:border-black/30')}
            >
              {preview ? (
                <img src={preview} alt="" className="max-h-[50vh] w-full rounded-3xl object-contain" />
              ) : (
                <span className="flex flex-col items-center gap-2 p-6 text-center text-sm text-black/60">
                  <ImagePlus size={36} className="text-black/35" />
                  <b className="text-ink">{t('community.pick')}</b>
                  {t('community.pickHint')}
                </span>
              )}
            </button>
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
            <textarea className="input min-h-24" placeholder={t('community.captionPh')} maxLength={500} value={caption} onChange={(e) => setCaption(e.target.value)} />
            <button className="btn-yellow w-full py-3.5" disabled={!file || send.isPending}>
              {send.isPending ? <LoaderCircle size={18} className="animate-spin" /> : <Camera size={18} />}
              {t('community.publish')}
            </button>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
