import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useMutation } from '@tanstack/react-query'
import { api, ApiError, errorText } from '../lib/api'
import type { AuthResponse } from '../lib/types'
import { useAuth } from '../store/auth'
import { toast } from '../store/toast'
import { useColors } from '../theme'
import { useT } from '../i18n'
import { Button, Field, Segmented, Txt } from '../components/ui'

export default function AuthScreen() {
  const c = useColors()
  const t = useT()
  const { next } = useLocalSearchParams<{ next?: string }>()
  const login = useAuth((s) => s.login)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = useMutation({
    mutationFn: () =>
      api<AuthResponse>(mode === 'login' ? '/auth/login' : '/auth/register', {
        method: 'POST',
        body: mode === 'login' ? { email: form.email.trim(), password: form.password } : { ...form, email: form.email.trim() },
      }),
    onSuccess: (res) => {
      login(res.token, res.user)
      toast(mode === 'login' ? t('auth.welcomeBack', { name: res.user.firstName }) : t('auth.welcome', { name: res.user.firstName }))
      if (router.canGoBack()) router.back()
      if (next === '/checkout') router.push('/checkout')
    },
    onError: (e) => {
      setErrors(e instanceof ApiError ? e.fields : {})
      toast(errorText(e), 'error')
    },
  })

  const set = (key: keyof typeof form) => (v: string) => setForm({ ...form, [key]: v })

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 6, marginBottom: 6 }}>
          <Txt size={28} weight="900">{mode === 'login' ? t('auth.loginTitle') : t('auth.registerTitle')}</Txt>
          <Txt muted>{mode === 'login' ? t('auth.loginText') : t('auth.registerText')}</Txt>
        </View>
        <Segmented
          value={mode}
          onChange={(m) => { setMode(m); setErrors({}) }}
          options={[{ value: 'login', label: t('auth.login') }, { value: 'register', label: t('auth.register') }]}
        />
        {mode === 'register' && (
          <>
            <Field label={t('auth.firstName')} value={form.firstName} onChangeText={set('firstName')} error={errors.firstName} autoComplete="given-name" />
            <Field label={t('auth.lastName')} value={form.lastName} onChangeText={set('lastName')} error={errors.lastName} autoComplete="family-name" />
          </>
        )}
        <Field
          label={t('auth.email')}
          value={form.email}
          onChangeText={set('email')}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
        />
        <Field
          label={t('auth.password')}
          value={form.password}
          onChangeText={set('password')}
          error={errors.password}
          secureTextEntry
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          onSubmitEditing={() => submit.mutate()}
        />
        {mode === 'register' && <Txt muted size={13}>{t('auth.bonus')}</Txt>}
        <Button title={mode === 'login' ? t('auth.login') : t('auth.createAccount')} loading={submit.isPending} onPress={() => submit.mutate()} style={{ marginTop: 6 }} />
        <Txt muted size={12} style={{ textAlign: 'center' }}>{t('auth.sameAccount')}</Txt>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
