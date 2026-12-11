import { useState } from 'react'
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller'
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
  // HU-IAM-001: null = login; 'ask' = pedir enlace; 'sent' = enlace pedido
  const [forgot, setForgot] = useState<null | 'ask' | 'sent'>(null)
  const [forgotError, setForgotError] = useState<string | null>(null)

  async function sendLink() {
    setForgotError(null)
    try {
      await gateway.forgotPassword!(email)
      setForgot('sent')
    } catch (e) {
      setForgotError(e instanceof Error ? e.message : 'No se pudo enviar el enlace')
    }
  }

  if (forgot) {
    return (
      <KeyboardAwareScrollView style={styles.fill} contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled" bottomOffset={24}>
        <View style={styles.card}>
          <Text style={styles.heading}>Recuperar clave</Text>
          {forgot === 'sent' ? (
            <Text style={styles.hint}>Si {email} tiene una cuenta activa, te llegará un correo con un enlace para crear una clave nueva. Vence en 1 hora.</Text>
          ) : (
            <>
              <Text style={styles.hint}>Escribe tu correo y te enviamos un enlace para crear una clave nueva.</Text>
              <Text style={styles.label}>Correo electrónico</Text>
              <TextInput accessibilityLabel="Correo electrónico" style={styles.input} value={email} onChangeText={setEmail}
                         autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
              {forgotError && <Text accessibilityRole="alert" style={styles.error}>{forgotError}</Text>}
              <Pressable accessibilityRole="button" accessibilityLabel="Enviar enlace" disabled={!email}
                         accessibilityState={{ disabled: !email }} onPress={() => void sendLink()}
                         style={[styles.button, !email && styles.buttonDisabled]}>
                <Text style={styles.buttonText}>Enviar enlace</Text>
              </Pressable>
            </>
          )}
          <Pressable accessibilityRole="button" onPress={() => setForgot(null)} style={styles.linkButton}>
            <Text style={styles.link}>Volver a iniciar sesión</Text>
          </Pressable>
        </View>
      </KeyboardAwareScrollView>
    )
  }

  return (
    <KeyboardAwareScrollView style={styles.fill} contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled" bottomOffset={24}>
      <View style={styles.brand}>
        <Image source={require('../../../../assets/logo.png')} style={styles.logo} accessibilityLabel="Fumiplagas Institucionales" />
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
        {gateway.forgotPassword && (
          <Pressable accessibilityRole="button" onPress={() => setForgot('ask')} style={styles.linkButton}>
            <Text style={styles.link}>¿Olvidaste tu clave?</Text>
          </Pressable>
        )}
      </View>
      <Text style={styles.foot}>© 2026 Fumiplagas Institucionales</Text>
    </KeyboardAwareScrollView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.surface },
  // Arriba, no centrado: los campos quedan en la mitad de arriba, lejos del teclado
  screen: { flexGrow: 1, backgroundColor: colors.surface, padding: 16, paddingTop: 56 },
  brand: { alignItems: 'center', marginBottom: 16 },
  logo: { width: 96, height: 96, resizeMode: 'contain' },
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: colors.outlineVariant, borderTopWidth: 4, borderTopColor: colors.accent, padding: 20 },
  heading: { fontSize: 22, fontWeight: '700', color: colors.onSurface, textAlign: 'center' },
  hint: { color: colors.onSurfaceVariant, textAlign: 'center', marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '600', letterSpacing: 0.6, color: colors.onSurfaceVariant, marginTop: 12, marginBottom: 6 },
  input: { height: 48, borderRadius: 8, borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: colors.input, paddingHorizontal: 12, fontSize: 16 },
  error: { marginTop: 12, color: colors.error, backgroundColor: colors.errorContainer, padding: 10, borderRadius: 8 },
  button: { marginTop: 20, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  linkButton: { marginTop: 16, alignItems: 'center', padding: 8 },
  link: { color: colors.accent, fontWeight: '600' },
  foot: { textAlign: 'center', marginTop: 24, fontSize: 12, color: colors.onSurfaceVariant },
})
