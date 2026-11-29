import type { ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native'
import { colors } from '../theme'

export function Screen({ title, subtitle, onBack, children, footer }: {
  title: string; subtitle?: string; onBack?: () => void; children: ReactNode; footer?: ReactNode
}) {
  return (
    <View style={s.screen}>
      <View style={s.header}>
        {onBack && (
          <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={onBack} style={s.back} hitSlop={12}>
            <Text style={s.backText}>←</Text>
          </Pressable>
        )}
        <View style={{ flex: 1 }}>
          <Text style={s.title} accessibilityRole="header">{title}</Text>
          {subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      {footer ? <View style={s.footer}>{footer}</View> : null}
    </View>
  )
}

export function Button({ label, onPress, variant = 'primary', disabled }: {
  label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger'; disabled?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.button, s[variant], disabled && s.disabled, pressed && { opacity: 0.85 }]}
    >
      <Text style={[s.buttonText, variant !== 'primary' && { color: variant === 'danger' ? colors.error : colors.primary }]}>
        {label}
      </Text>
    </Pressable>
  )
}

export function Card({ children, onPress, accessibilityLabel }: { children: ReactNode; onPress?: () => void; accessibilityLabel?: string }) {
  if (!onPress) return <View style={s.card}>{children}</View>
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress}
      style={({ pressed }) => [s.card, pressed && { opacity: 0.9 }]}>
      {children}
    </Pressable>
  )
}

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'ok' | 'warn' | 'error' }) {
  const bg = { neutral: '#e6eef5', ok: '#d8f5dc', warn: '#fff1c2', error: colors.errorContainer }[tone]
  const fg = { neutral: colors.onSurfaceVariant, ok: colors.primary, warn: '#7a5a00', error: colors.error }[tone]
  return <Text style={[s.badge, { backgroundColor: bg, color: fg }]}>{label}</Text>
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={s.label}>{children}</Text>
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text style={s.muted}>{children}</Text>
}

export function Input({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Label>{label}</Label>
      <TextInput accessibilityLabel={label} placeholderTextColor="#8a968a" style={s.input} {...props} />
    </View>
  )
}

/** Opciones excluyentes (segmentos). */
export function Choice<T extends string | number>({ label, options, value, onChange }: {
  label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void
}) {
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <View style={s.choices} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((o) => {
          const selected = o.value === value
          return (
            <Pressable key={String(o.value)} accessibilityRole="radio" accessibilityState={{ selected }}
              onPress={() => onChange(o.value)} style={[s.choice, selected && s.choiceOn]}>
              <Text style={[s.choiceText, selected && { color: '#fff' }]}>{o.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

/** Contador con botones grandes: se usa con guantes en campo. */
export function Counter({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <View style={s.counter}>
      <Text style={s.counterLabel}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Restar ${label}`} onPress={() => onChange(Math.max(0, value - 1))} style={s.step}>
        <Text style={s.stepText}>−</Text>
      </Pressable>
      <Text style={s.counterValue} accessibilityLabel={`${label}: ${value}`}>{value}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Sumar ${label}`} onPress={() => onChange(value + 1)} style={s.step}>
        <Text style={s.stepText}>+</Text>
      </Pressable>
    </View>
  )
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Choice label={label} value={value ? 'si' : 'no'} onChange={(v) => onChange(v === 'si')}
      options={[{ value: 'no', label: 'No' }, { value: 'si', label: 'Sí' }]} />
  )
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 48, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#e3ebe2' },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: '#eef3f7' },
  backText: { fontSize: 22, color: colors.primary, fontWeight: '700' },
  title: { fontSize: 20, fontWeight: '700', color: colors.onSurface },
  subtitle: { fontSize: 13, color: colors.onSurfaceVariant, marginTop: 2 },
  body: { padding: 16, gap: 12, paddingBottom: 32 },
  footer: { padding: 16, gap: 8, backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#e3ebe2' },
  button: { minHeight: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.primary },
  danger: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.error },
  disabled: { opacity: 0.45 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, gap: 6, borderWidth: 1, borderColor: '#e3ebe2' },
  badge: { alignSelf: 'flex-start', fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  label: { fontSize: 13, fontWeight: '600', color: colors.onSurfaceVariant },
  muted: { fontSize: 14, color: colors.onSurfaceVariant },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: 8, paddingHorizontal: 12, fontSize: 16, backgroundColor: colors.input, color: colors.onSurface },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 44, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: colors.outlineVariant, justifyContent: 'center', backgroundColor: '#fff' },
  choiceOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  choiceText: { fontSize: 15, fontWeight: '600', color: colors.onSurface },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  counterLabel: { flex: 1, fontSize: 16, color: colors.onSurface },
  step: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#eef3f7', alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 24, fontWeight: '700', color: colors.primary },
  counterValue: { minWidth: 36, textAlign: 'center', fontSize: 20, fontWeight: '700', color: colors.onSurface },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  h2: { fontSize: 16, fontWeight: '700', color: colors.onSurface },
})
