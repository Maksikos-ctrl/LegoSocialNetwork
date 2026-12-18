import { type ReactNode } from 'react'
import {
  ActivityIndicator, Pressable, StyleSheet, Switch, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import { radius, useColors } from '../theme'

export type IconName = keyof typeof Ionicons.glyphMap

export function Txt({ style, muted, weight, size, children, numberOfLines }: {
  style?: StyleProp<TextStyle>; muted?: boolean; weight?: '400' | '500' | '600' | '700' | '800' | '900'
  size?: number; children: ReactNode; numberOfLines?: number
}) {
  const c = useColors()
  return (
    <Text numberOfLines={numberOfLines} style={[{ color: muted ? c.muted : c.text, fontSize: size ?? 15, fontWeight: weight ?? '400' }, style]}>
      {children}
    </Text>
  )
}

export function Title({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Txt size={22} weight="900" style={[{ letterSpacing: -0.4 }, style]}>{children}</Txt>
}

type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  title: string
  icon?: IconName
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'yellow'
  loading?: boolean
  small?: boolean
  style?: StyleProp<ViewStyle>
}

export function Button({ title, icon, variant = 'primary', loading, small, style, disabled, ...rest }: ButtonProps) {
  const c = useColors()
  const bg = { primary: c.primary, secondary: c.cardAlt, danger: c.red, ghost: 'transparent', yellow: c.yellow }[variant]
  const fg = { primary: c.onPrimary, secondary: c.text, danger: '#fff', ghost: c.text, yellow: c.ink }[variant]
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        variant === 'ghost' && { borderWidth: 1, borderColor: c.border },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={small ? 16 : 19} color={fg} />}
          <Text style={{ color: fg, fontWeight: '700', fontSize: small ? 13 : 16 }}>{title}</Text>
        </>
      )}
    </Pressable>
  )
}

export function IconButton({ icon, onPress, color, size = 22, label, style }: {
  icon: IconName; onPress?: () => void; color?: string; size?: number; label: string; style?: StyleProp<ViewStyle>
}) {
  const c = useColors()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, { backgroundColor: c.card, borderColor: c.border, opacity: pressed ? 0.7 : 1 }, style]}
    >
      <Ionicons name={icon} size={size} color={color ?? c.text} />
    </Pressable>
  )
}

export function Chip({ label, active, onPress, color }: { label: string; active?: boolean; onPress?: () => void; color?: string }) {
  const c = useColors()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={[styles.chip, { backgroundColor: active ? c.primary : c.card, borderColor: active ? c.primary : c.border }]}
    >
      {color && <View style={[styles.dot, { backgroundColor: color }]} />}
      <Text style={{ color: active ? c.onPrimary : c.text, fontWeight: '600', fontSize: 13 }}>{label}</Text>
    </Pressable>
  )
}

export function Field({ label, error, style, ...rest }: TextInputProps & { label?: string; error?: string }) {
  const c = useColors()
  return (
    <View style={{ gap: 6 }}>
      {label && <Txt size={13} weight="600">{label}</Txt>}
      <TextInput
        placeholderTextColor={c.muted}
        style={[styles.input, { backgroundColor: c.card, color: c.text, borderColor: error ? c.red : c.border }, style]}
        {...rest}
      />
      {error && <Txt size={12} style={{ color: c.red }}>{error}</Txt>}
    </View>
  )
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors()
  return <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }, style]}>{children}</View>
}

export function Row({ children, style, gap = 8 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>
}

export function ToggleRow({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  const c = useColors()
  return (
    <Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
      <View style={{ flex: 1 }}>
        <Txt weight="600">{label}</Txt>
        {hint && <Txt size={12} muted>{hint}</Txt>}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: c.green, false: c.border }} />
    </Row>
  )
}

export function ListItem({ icon, label, value, onPress, danger }: { icon: IconName; label: string; value?: string; onPress?: () => void; danger?: boolean }) {
  const c = useColors()
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.listItem, { opacity: pressed ? 0.6 : 1 }]}>
      <Ionicons name={icon} size={20} color={danger ? c.red : c.text} />
      <Txt weight="600" style={{ flex: 1, color: danger ? c.red : c.text }}>{label}</Txt>
      {value && <Txt muted size={14}>{value}</Txt>}
      {onPress && !danger && <Ionicons name="chevron-forward" size={18} color={c.muted} />}
    </Pressable>
  )
}

export function Empty({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: ReactNode }) {
  const c = useColors()
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: c.yellow }]}>
        <Ionicons name={icon} size={34} color={c.ink} />
      </View>
      <Txt size={19} weight="800" style={{ textAlign: 'center' }}>{title}</Txt>
      {text && <Txt muted style={{ textAlign: 'center' }}>{text}</Txt>}
      {action}
    </View>
  )
}

export function Loading() {
  const c = useColors()
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, backgroundColor: c.bg }}>
      <ActivityIndicator size="large" color={c.text} />
    </View>
  )
}

export function Badge({ label, color, textColor = '#fff' }: { label: string; color: string; textColor?: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={{ color: textColor, fontSize: 11, fontWeight: '800' }}>{label}</Text>
    </View>
  )
}

export function Stars({ value, size = 14, onChange }: { value: number; size?: number; onChange?: (v: number) => void }) {
  return (
    <Row gap={2}>
      {[1, 2, 3, 4, 5].map((i) => {
        const name: IconName = value >= i ? 'star' : value >= i - 0.5 ? 'star-half' : 'star-outline'
        const star = <Ionicons name={name} size={size} color="#f5a400" />
        return onChange ? (
          <Pressable key={i} onPress={() => onChange(i)} hitSlop={6} accessibilityLabel={`${i}`}>{star}</Pressable>
        ) : (
          <View key={i}>{star}</View>
        )
      })}
    </Row>
  )
}

export function Stepper({ value, min = 1, max, onChange }: { value: number; min?: number; max: number; onChange: (v: number) => void }) {
  const c = useColors()
  return (
    <Row gap={0} style={[styles.stepper, { borderColor: c.border, backgroundColor: c.card }]}>
      <Pressable disabled={value <= min} onPress={() => onChange(value - 1)} style={styles.stepBtn} hitSlop={4} accessibilityLabel="-">
        <Ionicons name="remove" size={16} color={value <= min ? c.muted : c.text} />
      </Pressable>
      <Txt weight="700" style={{ minWidth: 22, textAlign: 'center' }}>{value}</Txt>
      <Pressable disabled={value >= max} onPress={() => onChange(value + 1)} style={styles.stepBtn} hitSlop={4} accessibilityLabel="+">
        <Ionicons name="add" size={16} color={value >= max ? c.muted : c.text} />
      </Pressable>
    </Row>
  )
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const c = useColors()
  return (
    <Row gap={4} style={[styles.segmented, { backgroundColor: c.cardAlt }]}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={[styles.segment, active && { backgroundColor: c.card }]}>
            <Text style={{ color: active ? c.text : c.muted, fontWeight: '700', fontSize: 13 }}>{o.label}</Text>
          </Pressable>
        )
      })}
    </Row>
  )
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
      <Txt size={18} weight="800">{title}</Txt>
      {action}
    </Row>
  )
}

export const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, paddingHorizontal: 20, borderRadius: radius.md },
  buttonSmall: { height: 38, paddingHorizontal: 14, borderRadius: radius.sm },
  iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18, borderWidth: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  input: { height: 50, borderRadius: radius.sm, borderWidth: 1, paddingHorizontal: 14, fontSize: 16 },
  card: { borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, padding: 16 },
  listItem: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  empty: { alignItems: 'center', gap: 10, padding: 32, paddingTop: 60 },
  emptyIcon: { width: 76, height: 76, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  badge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start' },
  stepper: { borderWidth: 1, borderRadius: 10, height: 36 },
  stepBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  segmented: { padding: 4, borderRadius: 12 },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 9 },
})
