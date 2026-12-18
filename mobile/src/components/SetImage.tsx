import { View, type StyleProp, type ViewStyle } from 'react-native'
import { Image } from 'expo-image'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useColors } from '../theme'

/** Set photo on a white tile (product shots are on white, so they look right in dark mode too). */
export function SetImage({ uri, style, padding = 10 }: { uri: string | null; style?: StyleProp<ViewStyle>; padding?: number }) {
  const c = useColors()
  return (
    <View style={[{ backgroundColor: '#fff', borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, style]}>
      {uri ? (
        <Image source={{ uri }} contentFit="contain" transition={200} style={{ width: '100%', height: '100%', margin: padding }} />
      ) : (
        <Ionicons name="cube-outline" size={36} color={c.muted} />
      )}
    </View>
  )
}
