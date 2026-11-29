import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { LoginScreen } from './src/iam/adapter/in/LoginScreen'
import { httpAuthGateway } from './src/iam/adapter/out/httpAuthGateway'
import { secureSessionStore } from './src/iam/adapter/out/secureSessionStore'
import { TechnicianApp } from './src/operations/adapter/in/TechnicianApp'
import { firstName, type Session } from './src/iam/domain/session'
import { colors } from './src/theme'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    secureSessionStore.load().then((s) => { setSession(s); setReady(true) })
  }, [])

  async function onLogin(s: Session) {
    await secureSessionStore.save(s)
    setSession(s)
  }

  async function logout() {
    await secureSessionStore.clear()
    setSession(null)
  }

  if (!ready) return null
  if (!session) return <><LoginScreen gateway={httpAuthGateway} onLogin={onLogin} /><StatusBar style="dark" /></>

  if (session.role === 'TECHNICIAN') return <><TechnicianApp session={session} onLogout={() => void logout()} /><StatusBar style="dark" /></>

  // Dashboard del cliente (HU-CLI-001) llega en R3.
  return (
    <View style={styles.home}>
      <Text style={styles.hello}>Hola, {firstName(session.fullName)}</Text>
      <Text>Portal del cliente (próximamente)</Text>
      <Pressable accessibilityRole="button" onPress={() => void logout()} style={styles.logout}>
        <Text style={{ color: colors.primary, fontWeight: '600' }}>Cerrar sesión</Text>
      </Pressable>
      <StatusBar style="dark" />
    </View>
  )
}

const styles = StyleSheet.create({
  home: { flex: 1, backgroundColor: colors.surface, padding: 24, paddingTop: 64, gap: 8 },
  hello: { fontSize: 24, fontWeight: '700', color: colors.onSurface },
  logout: { marginTop: 16, padding: 12, borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: 8, alignSelf: 'flex-start' },
})
