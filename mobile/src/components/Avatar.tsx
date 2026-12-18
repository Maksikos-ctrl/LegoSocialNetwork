import { Text, View } from 'react-native'
import type { Collector } from '../lib/types'

export function Avatar({ collector, size = 40 }: { collector: Pick<Collector, 'name' | 'avatarColor'>; size?: number }) {
  const initials = collector.name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase()
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: collector.avatarColor ?? '#006cb7', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.38 }}>{initials}</Text>
    </View>
  )
}
