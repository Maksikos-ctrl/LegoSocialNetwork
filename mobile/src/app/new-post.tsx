import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Image } from 'expo-image'
import Ionicons from '@expo/vector-icons/Ionicons'
import * as ImagePicker from 'expo-image-picker'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, errorText } from '../lib/api'
import type { Post } from '../lib/types'
import { useColors } from '../theme'
import { toast } from '../store/toast'
import { useT } from '../i18n'
import { Button, Card, Field, Row, Txt } from '../components/ui'

type Picked = { uri: string; mimeType: string; name: string; size?: number; file?: File }

export default function NewPost() {
  const c = useColors()
  const t = useT()
  const qc = useQueryClient()
  const { setId, setName } = useLocalSearchParams<{ setId?: string; setName?: string }>()
  const [photo, setPhoto] = useState<Picked | null>(null)
  const [caption, setCaption] = useState('')

  const pick = async (camera: boolean) => {
    if (camera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync()
      if (!perm.granted) { toast(t('community.noPermission'), 'error'); return }
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.85, allowsEditing: true, aspect: [1, 1] }
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts)
    if (res.canceled || !res.assets?.length) return
    const a = res.assets[0]
    const mimeType = a.mimeType ?? 'image/jpeg'
    if (!/^image\/(jpeg|png|webp)$/.test(mimeType)) { toast(t('community.badType'), 'error'); return }
    if (a.fileSize && a.fileSize > 6_000_000) { toast(t('community.tooLarge'), 'error'); return }
    setPhoto({ uri: a.uri, mimeType, name: a.fileName ?? `build.${mimeType.split('/')[1]}`, size: a.fileSize, file: a.file })
  }

  const send = useMutation({
    mutationFn: () => {
      const form = new FormData()
      if (Platform.OS === 'web' && photo!.file) form.append('image', photo!.file)
      // React Native's FormData takes a { uri, name, type } object for files
      else form.append('image', { uri: photo!.uri, name: photo!.name, type: photo!.mimeType } as unknown as Blob)
      if (caption.trim()) form.append('caption', caption.trim())
      if (setId) form.append('setId', setId)
      return api<Post>('/posts', { method: 'POST', form })
    },
    onSuccess: () => {
      toast(t('community.posted'))
      qc.invalidateQueries({ queryKey: ['feed'] })
      qc.invalidateQueries({ queryKey: ['collector'] })
      router.back()
    },
    onError: (e) => toast(errorText(e), 'error'),
  })

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        {setName ? (
          <Card style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Ionicons name="cube-outline" size={18} color={c.text} />
            <Txt weight="600" style={{ flex: 1 }}>{setName}</Txt>
          </Card>
        ) : null}
        {photo ? (
          <Pressable onPress={() => pick(false)}>
            <Image source={{ uri: photo.uri }} contentFit="cover" style={{ width: '100%', aspectRatio: 1, borderRadius: 20 }} />
          </Pressable>
        ) : (
          <View style={{ aspectRatio: 1, borderRadius: 20, borderWidth: 2, borderStyle: 'dashed', borderColor: c.border, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20 }}>
            <Ionicons name="image-outline" size={48} color={c.muted} />
            <Txt muted style={{ textAlign: 'center' }}>{t('community.pickHint')}</Txt>
          </View>
        )}
        <Row>
          <Button variant="secondary" icon="images-outline" title={t('community.gallery')} onPress={() => pick(false)} style={{ flex: 1 }} />
          {Platform.OS !== 'web' && <Button variant="secondary" icon="camera-outline" title={t('community.camera')} onPress={() => pick(true)} style={{ flex: 1 }} />}
        </Row>
        <Field
          label={t('community.caption')}
          value={caption}
          onChangeText={setCaption}
          multiline
          maxLength={500}
          style={{ height: 100, paddingTop: 12, textAlignVertical: 'top' }}
        />
        <Button variant="yellow" icon="send" title={t('community.publish')} disabled={!photo} loading={send.isPending} onPress={() => send.mutate()} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
