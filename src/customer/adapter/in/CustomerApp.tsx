import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { Session } from '../../../iam/domain/session'
import { colors } from '../../../theme'
import { httpPortalApi } from '../out/httpPortalApi'
import { AccountScreen, AlertsScreen, CertificatesScreen, HomeScreen, RequestScreen, ServiceScreen, ServicesScreen } from './CustomerScreens'

export type CustomerRoute =
  | { name: 'home' } | { name: 'services' } | { name: 'certificates' } | { name: 'alerts' } | { name: 'account' }
  | { name: 'service'; id: string } | { name: 'request' }

export interface CustomerNav { go: (r: CustomerRoute) => void; back: () => void }

const TABS = [['home', 'Inicio'], ['services', 'Servicios'], ['certificates', 'Certificados'], ['alerts', 'Alertas'], ['account', 'Cuenta']] as const

/** Portal del cliente en la app (R3/R4): HU-CLI-001…007. Todo limitado a su empresa (RN-IAM-02). */
export function CustomerApp({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const api = useMemo(() => httpPortalApi(session.accessToken), [session])
  const [stack, setStack] = useState<CustomerRoute[]>([{ name: 'home' }])
  const route = stack[stack.length - 1]
  const nav: CustomerNav = {
    go: (r) => setStack((s) => [...s, r]),
    back: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)),
  }

  let screen
  switch (route.name) {
    case 'home': screen = <HomeScreen api={api} nav={nav} session={session} />; break
    case 'services': screen = <ServicesScreen api={api} nav={nav} />; break
    case 'service': screen = <ServiceScreen api={api} nav={nav} id={route.id} />; break
    case 'certificates': screen = <CertificatesScreen api={api} />; break
    case 'alerts': screen = <AlertsScreen api={api} nav={nav} />; break
    case 'request': screen = <RequestScreen api={api} nav={nav} />; break
    case 'account': screen = <AccountScreen api={api} session={session} onLogout={onLogout} />; break
  }

  const tab = stack.length === 1 ? route.name : null
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{screen}</View>
      {tab && (
        <View style={st.tabs} accessibilityRole="tablist">
          {TABS.map(([name, label]) => (
            <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: tab === name }}
              onPress={() => setStack([{ name } as CustomerRoute])} style={st.tab}>
              <Text style={[st.tabText, tab === name && st.tabOn]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  )
}

const st = StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#e3ebe2', paddingBottom: 8 },
  tab: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 12, fontWeight: '600', color: colors.onSurfaceVariant },
  tabOn: { color: colors.primary, fontWeight: '800' },
})
