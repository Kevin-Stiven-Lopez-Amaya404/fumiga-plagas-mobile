import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller'
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native'
import { colors } from '../theme'

// Componentes al estilo del diseño de Stitch (diseno/export-1..3), con la marca de Fumiplagas Institucionales.

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name']

export function Icon({ name, size = 20, color = colors.primary }: { name: IconName; size?: number; color?: string }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} accessibilityElementsHidden importantForAccessibility="no" />
}

const logo = require('../../assets/logo.png')

/**
 * Pantalla con encabezado. Con `brand` muestra el logo y "quién · sección" (como en Stitch);
 * con `onBack`, una flecha para volver.
 */
export function Screen({ title, subtitle, onBack, children, footer, brand, onRefresh }: {
  title: string; subtitle?: string; onBack?: () => void; children: ReactNode; footer?: ReactNode
  brand?: { who: string; initials?: string; onAvatar?: () => void }
  /** Deslizar hacia abajo para actualizar (listas). */
  onRefresh?: () => Promise<unknown>
}) {
  const [refreshing, setRefreshing] = useState(false)
  const pull = onRefresh && (() => { setRefreshing(true); void onRefresh().finally(() => setRefreshing(false)) })
  return (
    <View style={s.screen}>
      <View style={s.header}>
        {onBack ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={onBack} style={s.back} hitSlop={12}>
            <Icon name="arrow-left" size={22} />
          </Pressable>
        ) : brand ? <Image source={logo} style={s.logo} accessibilityLabel="Fumiplagas Institucionales" /> : null}
        <View style={{ flex: 1 }}>
          <Text style={s.title} accessibilityRole="header" numberOfLines={2}>{title}</Text>
          {(subtitle ?? brand?.who) ? <Text style={s.subtitle} numberOfLines={1}>{subtitle ?? brand?.who}</Text> : null}
        </View>
        {brand?.initials ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Mi perfil" onPress={brand.onAvatar} style={s.avatar}>
            <Text style={s.avatarText}>{brand.initials}</Text>
          </Pressable>
        ) : null}
      </View>
      {/* El campo activo sube por encima del teclado y del pie (Android edge-to-edge, guía "Keyboard handling" de Expo) */}
      <KeyboardAwareScrollView testID="screen-body" contentContainerStyle={s.body} keyboardShouldPersistTaps="handled" bottomOffset={footer ? 110 : 24}
        refreshControl={pull ? <RefreshControl refreshing={refreshing} onRefresh={pull} colors={[colors.primary]} tintColor={colors.primary} /> : undefined}>{children}</KeyboardAwareScrollView>
      {footer ? <KeyboardStickyView><View style={s.footer}>{footer}</View></KeyboardStickyView> : null}
    </View>
  )
}

export function Button({ label, onPress, variant = 'primary', disabled, icon }: {
  label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger' | 'soft'; disabled?: boolean; icon?: IconName
}) {
  const fg = variant === 'primary' ? '#fff' : variant === 'danger' ? colors.error : colors.primary
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.button, s[variant], disabled && s.disabled, pressed && { opacity: 0.85 }]}
    >
      {icon && <Icon name={icon} color={fg} />}
      <Text style={[s.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  )
}

export function Card({ children, onPress, accessibilityLabel, tone }: {
  children: ReactNode; onPress?: () => void; accessibilityLabel?: string; tone?: 'alert' | 'active' | 'soft'
}) {
  const style = [s.card, tone && s[`card_${tone}`]]
  if (!onPress) return <View style={style}>{children}</View>
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress}
      style={({ pressed }) => [...style, pressed && { opacity: 0.9 }]}>
      {children}
    </Pressable>
  )
}

/** Título de tarjeta con ícono, como "Productos a aplicar" en Stitch. */
export function CardTitle({ icon, children, right }: { icon?: IconName; children: ReactNode; right?: ReactNode }) {
  return (
    <View style={[s.row, { marginBottom: 2 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
        {icon && <Icon name={icon} size={22} />}
        <Text style={s.cardTitle}>{children}</Text>
      </View>
      {right}
    </View>
  )
}

const TONES = {
  neutral: { bg: '#e6eef5', fg: colors.onSurfaceVariant },
  ok: { bg: '#d6f1ec', fg: '#00695c' },
  warn: { bg: '#fff1c2', fg: '#7a5a00' },
  error: { bg: colors.errorContainer, fg: colors.error },
  info: { bg: '#dce9f7', fg: colors.primary },
} as const

export function Badge({ label, tone = 'neutral', icon }: { label: string; tone?: keyof typeof TONES; icon?: IconName }) {
  const t = TONES[tone]
  return (
    <View style={[s.badge, { backgroundColor: t.bg }]}>
      {icon && <Icon name={icon} size={14} color={t.fg} />}
      <Text style={[s.badgeText, { color: t.fg }]}>{label}</Text>
    </View>
  )
}

/** Filtros en píldoras con desplazamiento horizontal ("Todas (12) · Pendientes (5) …"). */
export function Chips<T extends string>({ options, value, onChange, label }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" accessibilityLabel={label}
      contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <Pressable key={o.value} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)}
            style={[s.chip, on && s.chipOn]}>
            <Text style={[s.chipText, on && { color: '#fff' }]}>{o.label}</Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

/** Varias opciones a la vez (p. ej. "¿Qué podemos mejorar?"), en filas que bajan si no caben. */
export function MultiChips<T extends string>({ options, value, onChange, label }: {
  options: { value: T; label: string }[]; value: T[]; onChange: (v: T[]) => void; label: string
}) {
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => {
          const on = value.includes(o.value)
          return (
            <Pressable key={o.value} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={o.label}
              onPress={() => onChange(on ? value.filter((x) => x !== o.value) : [...value, o.value])} style={[s.chip, on && s.chipOn]}>
              <Text style={[s.chipText, on && { color: '#fff' }]}>{o.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

/** Indicador grande ("12 Producción", "28/28 estaciones"). */
export function Stat({ value, label, tone }: { value: string | number; label: string; tone?: 'error' | 'ok' }) {
  return (
    <View style={s.stat}>
      <Text style={[s.statValue, tone === 'error' && { color: colors.error }, tone === 'ok' && { color: colors.accent }]}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  )
}

export function Progress({ done, total, label }: { done: number; total: number; label?: string }) {
  return (
    <View style={s.bar} accessibilityLabel={label ?? `${done} de ${total}`}>
      <View style={[s.fill, { width: `${(done / Math.max(1, total)) * 100}%` }]} />
    </View>
  )
}

/** Dato con ícono, como "📍 Bodega 42" en las tarjetas de Stitch. */
export function Info({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Icon name={icon} size={16} color={colors.onSurfaceVariant} />
      <Text style={[s.muted, { flex: 1 }]}>{children}</Text>
    </View>
  )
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
      <TextInput accessibilityLabel={label} placeholderTextColor="#8a96a3" style={s.input} {...props} />
    </View>
  )
}

/** Opciones excluyentes con botones grandes (se usan con guantes en campo). */
export function Choice<T extends string | number>({ label, options, value, onChange, columns }: {
  label: string; options: { value: T; label: string; icon?: IconName }[]; value: T; onChange: (v: T) => void; columns?: number
}) {
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <View style={s.choices} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((o) => {
          const selected = o.value === value
          return (
            <Pressable key={String(o.value)} accessibilityRole="radio" accessibilityState={{ selected }}
              accessibilityLabel={o.label} onPress={() => onChange(o.value)}
              style={[s.choice, columns ? { width: `${100 / columns - 3}%` } : { flexGrow: 1 }, selected && s.choiceOn]}>
              {o.icon && <Icon name={o.icon} color={selected ? '#fff' : colors.primary} />}
              <Text style={[s.choiceText, selected && { color: '#fff' }]}>{o.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

/** Contador con botones grandes: se usa con guantes en campo. */
export function Counter({ label, value, onChange, hint }: { label: string; value: number; onChange: (v: number) => void; hint?: string }) {
  return (
    <View style={s.counter}>
      <View style={{ flex: 1 }}>
        <Text style={s.counterLabel}>{label}</Text>
        {hint ? <Text style={s.statLabel}>{hint}</Text> : null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Restar ${label}`} onPress={() => onChange(Math.max(0, value - 1))} style={s.step}>
        <Icon name="minus" size={22} />
      </Pressable>
      {/* se puede escribir el número: en una lámpara caen 150 moscas (formato FMP-SST-F-034) */}
      <TextInput style={[s.counterValue, { minWidth: 56, textAlign: 'center', padding: 0 }]} accessibilityLabel={label} keyboardType="number-pad"
        value={String(value)} selectTextOnFocus maxLength={5}
        onChangeText={(t) => onChange(Math.min(10_000, Number.parseInt(t.replace(/\D/g, '') || '0', 10)))} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Sumar ${label}`} onPress={() => onChange(value + 1)} style={[s.step, s.stepPlus]}>
        <Icon name="plus" size={22} color="#fff" />
      </Pressable>
    </View>
  )
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Choice label={label} value={value ? 'si' : 'no'} onChange={(v) => onChange(v === 'si')}
      options={[{ value: 'si', label: 'Sí' }, { value: 'no', label: 'No' }]} />
  )
}

/** Barra inferior con íconos; la pestaña activa va en una píldora, como en Stitch. */
export function TabBar<T extends string>({ tabs, active, onChange }: {
  tabs: { name: T; label: string; icon: IconName; badge?: number }[]; active: T | null; onChange: (t: T) => void
}) {
  return (
    <View style={s.tabs} accessibilityRole="tablist">
      {tabs.map((t) => {
        const on = t.name === active
        return (
          <Pressable key={t.name} accessibilityRole="tab" accessibilityState={{ selected: on }}
            accessibilityLabel={t.badge ? `${t.label}, ${t.badge} pendientes` : t.label}
            onPress={() => onChange(t.name)} style={s.tab}>
            <View style={[s.tabPill, on && s.tabPillOn]}>
              <Icon name={t.icon} size={22} color={on ? '#fff' : colors.onSurfaceVariant} />
              {t.badge ? <Text style={s.tabBadge}>{t.badge}</Text> : null}
            </View>
            <Text style={[s.tabText, on && s.tabOn]} numberOfLines={1}>{t.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function initials(fullName: string): string {
  return fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('')
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 48, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#e3e9ef' },
  logo: { width: 40, height: 40, resizeMode: 'contain' },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: '#eef3f7' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '700' },
  title: { fontSize: 20, fontWeight: '700', color: colors.primary },
  subtitle: { fontSize: 13, color: colors.onSurfaceVariant, marginTop: 2, fontWeight: '500' },
  body: { padding: 16, gap: 14, paddingBottom: 32 },
  footer: { padding: 16, gap: 8, backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#e3e9ef' },
  button: { minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, flexDirection: 'row', gap: 8 },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: colors.primary },
  soft: { backgroundColor: colors.accentSoft },
  danger: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: colors.error },
  disabled: { opacity: 0.45 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, gap: 8, borderWidth: 1, borderColor: '#e3e9ef' },
  card_alert: { backgroundColor: '#fdecec', borderColor: '#f3b8b8' },
  card_active: { backgroundColor: colors.accentSoft, borderColor: colors.accent, borderLeftWidth: 5 },
  card_soft: { backgroundColor: '#eef4fa', borderColor: '#eef4fa' },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.onSurface },
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  chip: { minHeight: 40, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, borderColor: colors.outlineVariant, justifyContent: 'center', backgroundColor: '#fff' },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, fontWeight: '700', color: colors.onSurface },
  stat: { flex: 1, backgroundColor: '#eef4fa', borderRadius: 12, padding: 12, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: 12, color: colors.onSurfaceVariant, textAlign: 'center' },
  bar: { height: 10, borderRadius: 5, backgroundColor: '#dfe6ee', overflow: 'hidden' },
  fill: { height: 10, backgroundColor: colors.accent },
  label: { fontSize: 12, fontWeight: '700', color: colors.onSurfaceVariant, letterSpacing: 0.6, textTransform: 'uppercase' },
  muted: { fontSize: 14, color: colors.onSurfaceVariant },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: 10, paddingHorizontal: 12, fontSize: 16, backgroundColor: colors.input, color: colors.onSurface },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 52, paddingHorizontal: 14, borderRadius: 12, backgroundColor: '#eef4fa', justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 6 },
  choiceOn: { backgroundColor: colors.primary },
  choiceText: { fontSize: 15, fontWeight: '700', color: colors.onSurface },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 12, backgroundColor: '#eef4fa' },
  counterLabel: { fontSize: 16, color: colors.onSurface, fontWeight: '600' },
  step: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  stepPlus: { backgroundColor: colors.primary },
  counterValue: { minWidth: 36, textAlign: 'center', fontSize: 22, fontWeight: '800', color: colors.onSurface },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  h2: { fontSize: 17, fontWeight: '700', color: colors.onSurface },
  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#e3e9ef', paddingBottom: 10, paddingTop: 6 },
  tab: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabPill: { paddingHorizontal: 16, paddingVertical: 4, borderRadius: 999 },
  tabPillOn: { backgroundColor: colors.primary },
  tabBadge: { position: 'absolute', top: -4, right: 4, backgroundColor: colors.error, color: '#fff', fontSize: 11, fontWeight: '800', borderRadius: 9, minWidth: 18, textAlign: 'center', overflow: 'hidden' },
  tabText: { fontSize: 12, fontWeight: '600', color: colors.onSurfaceVariant },
  tabOn: { color: colors.primary, fontWeight: '800' },
})
