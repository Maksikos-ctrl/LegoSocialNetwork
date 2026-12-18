import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SystemUI from 'expo-system-ui'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useColors } from '../theme'
import { useAuth } from '../store/auth'
import { syncWishlist, useWishlist } from '../store/wishlist'
import { useRefreshMe } from '../lib/queries'
import { Toaster } from '../components/Toaster'
import { useLang, useT } from '../i18n'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

/** Keeps the account in step with the device: reloads the user and merges the guest wishlist after sign-in. */
function AccountSync() {
  const token = useAuth((s) => s.token)
  const refreshMe = useRefreshMe()
  useEffect(() => {
    if (!token) {
      if (useWishlist.getState().synced) useWishlist.getState().reset()
      queryClient.removeQueries({ queryKey: ['orders'] })
      return
    }
    refreshMe()
    syncWishlist().catch(() => undefined)
  }, [token, refreshMe])
  return null
}

export default function RootLayout() {
  const c = useColors()
  const t = useT()
  const lang = useLang((s) => s.lang)
  const [ready, setReady] = useState(useAuth.persist.hasHydrated())

  useEffect(() => {
    if (ready) return
    return useAuth.persist.onFinishHydration(() => setReady(true))
  }, [ready])

  // server texts (descriptions, errors) come back in the chosen language
  useEffect(() => {
    queryClient.invalidateQueries()
  }, [lang])

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg).catch(() => undefined)
  }, [c.bg])

  const navTheme = {
    ...(c.dark ? DarkTheme : DefaultTheme),
    colors: {
      ...(c.dark ? DarkTheme : DefaultTheme).colors,
      background: c.bg, card: c.bg, text: c.text, border: c.border, primary: c.dark ? c.yellow : c.ink, notification: c.red,
    },
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={navTheme}>
          <StatusBar style={c.dark ? 'light' : 'dark'} />
          {ready ? <AccountSync /> : null}
          <View style={{ flex: 1, backgroundColor: c.bg }}>
            <Stack screenOptions={{ headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal', headerTitleStyle: { fontWeight: '800' } }}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="set/[slug]" options={{ title: '' }} />
              <Stack.Screen name="checkout" options={{ title: t('checkout.title') }} />
              <Stack.Screen name="order/[number]" options={{ title: t('order.title') }} />
              <Stack.Screen name="auth" options={{ presentation: 'modal', title: '' }} />
              <Stack.Screen name="collector/[handle]" options={{ title: '' }} />
              <Stack.Screen name="new-post" options={{ presentation: 'modal', title: t('community.newPost') }} />
              <Stack.Screen name="points" options={{ title: t('points.title') }} />
              <Stack.Screen name="profile" options={{ title: t('profile.title') }} />
              <Stack.Screen name="settings" options={{ title: t('settings.title') }} />
            </Stack>
            <Toaster />
          </View>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}
