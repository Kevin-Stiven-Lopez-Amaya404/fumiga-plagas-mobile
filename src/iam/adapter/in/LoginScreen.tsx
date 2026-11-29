import { useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { colors } from '../../../theme'
import type { AuthGateway } from '../../application/ports'
import { useLogin } from '../../application/useLogin'
import type { Session } from '../../domain/session'

/** Pantalla "Login" movil (diseno/export-1/login). */
export function LoginScreen({ gateway, onLogin }: { gateway: AuthGateway; onLogin: (s: Session) => void }) {
  const { submit, error, loading } = useLogin(gateway, onLogin)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const disabled = loading || !email || !password

  return (
    <View style={styles.screen}>
      <View style={styles.brand}>
        <View style={styles.mark}><Text style={styles.markText}>FP</Text></View>
        <Text style={styles.title}>FUMIGA PLAGAS</Text>
        <Text style={styles.subtitle}>Protegemos lo que te importa</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Iniciar sesión</Text>
        <Text style={styles.hint}>Bienvenido de nuevo</Text>

        <Text style={styles.label} nativeID="emailLabel">Correo electrónico</Text>
        <TextInput accessibilityLabel="Correo electrónico" style={styles.input} value={email} onChangeText={setEmail}
                   autoCapitalize="none" autoComplete="email" keyboardType="email-address"
                   placeholder="ejemplo@fumigaplagas.co" />

        <Text style={styles.label}>Contraseña</Text>
        <TextInput accessibilityLabel="Contraseña" style={styles.input} value={password} onChangeText={setPassword}
                   secureTextEntry autoComplete="password" />

        {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

        <Pressable accessibilityRole="button" accessibilityLabel="Iniciar sesión" disabled={disabled}
                   accessibilityState={{ disabled }} onPress={() => void submit(email, password)}
                   style={[styles.button, disabled && styles.buttonDisabled]}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Iniciar sesión</Text>}
        </Pressable>
      </View>
      <Text style={styles.foot}>© 2026 Fumiga Plagas</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface, justifyContent: 'center', padding: 16 },
  brand: { alignItems: 'center', marginBottom: 24 },
  mark: { width: 48, height: 48, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  markText: { color: '#fff', fontWeight: '700', fontSize: 18 },
  title: { marginTop: 8, color: colors.primary, fontWeight: '700', fontSize: 20 },
  subtitle: { color: colors.onSurfaceVariant, fontSize: 12 },
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: colors.outlineVariant, padding: 20 },
  heading: { fontSize: 22, fontWeight: '700', color: colors.onSurface, textAlign: 'center' },
  hint: { color: colors.onSurfaceVariant, textAlign: 'center', marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '600', letterSpacing: 0.6, color: colors.onSurfaceVariant, marginTop: 12, marginBottom: 6 },
  input: { height: 48, borderRadius: 8, borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: colors.input, paddingHorizontal: 12, fontSize: 16 },
  error: { marginTop: 12, color: colors.error, backgroundColor: colors.errorContainer, padding: 10, borderRadius: 8 },
  button: { marginTop: 20, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  foot: { textAlign: 'center', marginTop: 24, fontSize: 12, color: colors.onSurfaceVariant },
})
