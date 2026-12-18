import type { ColorValue } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import Tabs from 'expo-router/js-tabs'
import { useColors } from '../../theme'
import { useCartCount } from '../../store/cart'
import { useWishlist } from '../../store/wishlist'
import { useT } from '../../i18n'
import type { IconName } from '../../components/ui'

const icon = (name: IconName, active: IconName) =>
  ({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) => <Ionicons name={focused ? active : name} size={size} color={color as string} />

export default function TabsLayout() {
  const c = useColors()
  const t = useT()
  const cartCount = useCartCount()
  const wishCount = useWishlist((s) => s.items.length)

  return (
    <Tabs
      screenOptions={{
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '900', fontSize: 20 },
        tabBarActiveTintColor: c.dark ? c.yellow : c.ink,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.border },
        tabBarLabelStyle: { fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.shop'), headerShown: false, tabBarIcon: icon('storefront-outline', 'storefront') }} />
      <Tabs.Screen name="community" options={{ title: t('tabs.community'), tabBarIcon: icon('people-outline', 'people') }} />
      <Tabs.Screen
        name="wishlist"
        options={{ title: t('tabs.wishlist'), tabBarIcon: icon('heart-outline', 'heart'), tabBarBadge: wishCount || undefined, tabBarBadgeStyle: { backgroundColor: c.red } }}
      />
      <Tabs.Screen
        name="cart"
        options={{ title: t('tabs.cart'), tabBarIcon: icon('bag-outline', 'bag'), tabBarBadge: cartCount || undefined, tabBarBadgeStyle: { backgroundColor: c.yellow, color: c.ink } }}
      />
      <Tabs.Screen name="account" options={{ title: t('tabs.account'), tabBarIcon: icon('person-outline', 'person') }} />
    </Tabs>
  )
}
