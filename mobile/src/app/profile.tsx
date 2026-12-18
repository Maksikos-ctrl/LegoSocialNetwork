import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native'
import { Redirect, router } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ApiError, errorText } from '../lib/api'
import type { User } from '../lib/types'
import { useColors } from '../theme'
import { useAuth } from '../store/auth'
import { toast } from '../store/toast'
import { useT } from '../i18n'
import { Button, Card, Field, Row, SectionTitle, Txt } from '../components/ui'

const COLORS = ['#e3000b', '#006cb7', '#00a650', '#f57c00', '#8e24aa', '#121110', '#00897b', '#d81b60']

export default function Profile() {
  const c = useColors()
  const t = useT()
  const qc = useQueryClient()
  const user = useAuth((s) => s.user)
  const setUser = useAuth((s) => s.setUser)
  const [form, setForm] = useState({
    firstName: user?.firstName ?? '', lastName: user?.lastName ?? '', handle: user?.handle ?? '', bio: user?.bio ?? '',
    avatarColor: user?.avatarColor ?? COLORS[1],
  })
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({})

  const save = useMutation({
    mutationFn: () => api<User>('/me/profile', { method: 'PUT', body: { ...form, lang: user?.lang } }),
    onSuccess: (u) => {
      setUser(u)
      setErrors({})
      qc.invalidateQueries({ queryKey: ['collector'] })
      toast(t('profile.saved'))
      router.back()
    },
    onError: (e) => { setErrors(e instanceof ApiError ? e.fields : {}); toast(errorText(e), 'error') },
  })
  const changePw = useMutation({
    mutationFn: () => api('/me/password', { method: 'PUT', body: pw }),
    onSuccess: () => { setPw({ currentPassword: '', newPassword: '' }); setPwErrors({}); toast(t('profile.passwordChanged')) },
    onError: (e) => { setPwErrors(e instanceof ApiError ? e.fields : {}); toast(errorText(e), 'error') },
  })

  if (!user) return <Redirect href="/auth" />

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Card style={{ gap: 12 }}>
          <Field label={t('auth.firstName')} value={form.firstName} onChangeText={(v) => setForm({ ...form, firstName: v })} error={errors.firstName} />
          <Field label={t('auth.lastName')} value={form.lastName} onChangeText={(v) => setForm({ ...form, lastName: v })} error={errors.lastName} />
          <Field label={t('profile.handle')} value={form.handle} onChangeText={(v) => setForm({ ...form, handle: v.toLowerCase() })} error={errors.handle} autoCapitalize="none" autoCorrect={false} />
          <Field label={t('profile.bio')} value={form.bio} onChangeText={(v) => setForm({ ...form, bio: v })} error={errors.bio} multiline maxLength={300} style={{ height: 90, paddingTop: 12, textAlignVertical: 'top' }} />
          <View style={{ gap: 8 }}>
            <Txt size={13} weight="600">{t('profile.color')}</Txt>
            <Row gap={10} style={{ flexWrap: 'wrap' }}>
              {COLORS.map((col) => (
                <Pressable key={col} onPress={() => setForm({ ...form, avatarColor: col })} accessibilityLabel={col}
                  style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: col, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: form.avatarColor === col ? c.text : 'transparent' }}>
                  {form.avatarColor === col && <Ionicons name="checkmark" size={18} color="#fff" />}
                </Pressable>
              ))}
            </Row>
          </View>
          <Button title={t('profile.save')} loading={save.isPending} onPress={() => save.mutate()} />
        </Card>

        <SectionTitle title={t('profile.password')} />
        <Card style={{ gap: 12 }}>
          <Field label={t('profile.currentPassword')} value={pw.currentPassword} onChangeText={(v) => setPw({ ...pw, currentPassword: v })} error={pwErrors.currentPassword} secureTextEntry autoComplete="current-password" />
          <Field label={t('profile.newPassword')} value={pw.newPassword} onChangeText={(v) => setPw({ ...pw, newPassword: v })} error={pwErrors.newPassword} secureTextEntry autoComplete="new-password" />
          <Button variant="secondary" title={t('profile.changePassword')} loading={changePw.isPending} disabled={!pw.currentPassword || !pw.newPassword} onPress={() => changePw.mutate()} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
