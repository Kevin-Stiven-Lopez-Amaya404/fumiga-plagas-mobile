import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { KeyboardProvider } from 'react-native-keyboard-controller'
import { CustomerApp } from './src/customer/adapter/in/CustomerApp'
import { ChangePasswordScreen } from './src/iam/adapter/in/ChangePasswordScreen'
import { LoginScreen } from './src/iam/adapter/in/LoginScreen'
import { httpAuthGateway } from './src/iam/adapter/out/httpAuthGateway'
import { changePassword } from './src/iam/adapter/out/httpChangePassword'
import { secureSessionStore } from './src/iam/adapter/out/secureSessionStore'
import type { Session } from './src/iam/domain/session'
import { TechnicianApp } from './src/operations/adapter/in/TechnicianApp'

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
  let screen
  if (!session) {
    screen = <LoginScreen gateway={httpAuthGateway} onLogin={onLogin} />
  } else if (session.mustChangePassword) {
    // ADR-006: clave temporal entregada por el administrador
    screen = <ChangePasswordScreen fullName={session.fullName} onLogout={() => void logout()}
      onChange={(current, next) => changePassword(session.accessToken, current, next)}
      onDone={() => void onLogin({ ...session, mustChangePassword: false })} />
  } else if (session.role === 'TECHNICIAN') {
    screen = <TechnicianApp session={session} onLogout={() => void logout()} />
  } else {
    screen = <CustomerApp session={session} onLogout={() => void logout()} />
  }
  // El teclado nunca tapa lo que se escribe (Android edge-to-edge, guía "Keyboard handling" de Expo)
  return <KeyboardProvider>{screen}<StatusBar style="dark" /></KeyboardProvider>
}
