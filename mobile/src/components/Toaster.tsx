import { useEffect, useRef } from 'react'
import { Animated, StyleSheet, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useToast } from '../store/toast'

export function Toaster() {
  const current = useToast((s) => s.current)
  const hide = useToast((s) => s.hide)
  const insets = useSafeAreaInsets()
  const anim = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (!current) return
    anim.setValue(0)
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 7 }).start()
    const timer = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => hide())
    }, 2600)
    return () => clearTimeout(timer)
  }, [current, anim, hide])

  if (!current) return null
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.toast,
        { top: insets.top + 8, backgroundColor: current.kind === 'error' ? '#e3000b' : '#121110' },
        { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }) }] },
      ]}
    >
      <Ionicons name={current.kind === 'error' ? 'alert-circle' : 'checkmark-circle'} size={20} color={current.kind === 'error' ? '#fff' : '#ffd500'} />
      <Text style={styles.text}>{current.text}</Text>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute', left: 16, right: 16, zIndex: 100, flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 16, paddingVertical: 14, borderRadius: 16,
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  text: { color: '#fff', fontWeight: '600', flex: 1, fontSize: 14 },
})
