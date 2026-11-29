import { randomUUID } from 'expo-crypto'
import { useEffect, useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { Session } from '../../../iam/domain/session'
import { colors } from '../../../theme'
import { FieldWork, useFieldState } from '../../application/fieldWork'
import { asyncStorageKv } from '../out/asyncStorageKv'
import { httpFieldApi } from '../out/httpFieldApi'
import { ClosingScreen } from './ClosingScreen'
import { InspectionScreen } from './InspectionScreen'
import { OrderScreen } from './OrderScreen'
import { OrdersScreen } from './OrdersScreen'
import { ProductsScreen } from './ProductsScreen'
import { ProfileScreen } from './ProfileScreen'
import { StationsScreen } from './StationsScreen'
import { SyncScreen } from './SyncScreen'

export type Route =
  | { name: 'orders' } | { name: 'sync' } | { name: 'profile' }
  | { name: 'order'; orderId: string } | { name: 'stations'; orderId: string }
  | { name: 'inspect'; orderId: string; stationId: string }
  | { name: 'products'; orderId: string } | { name: 'closing'; orderId: string }

export interface Nav { go: (r: Route) => void; back: () => void; home: () => void }

/** App del técnico (R2): HU-TEC-002..009 sin conexión (ADR-003). */
export function TechnicianApp({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const work = useMemo(() => new FieldWork({
    api: httpFieldApi(session.accessToken),
    store: asyncStorageKv,
    storageKey: `fumiga.field.v1.${subjectOf(session)}`, // cola por usuario: dos técnicos en un teléfono no se mezclan
    newId: randomUUID,
    now: () => new Date().toISOString(),
  }), [session])
  const state = useFieldState(work)
  const [stack, setStack] = useState<Route[]>([{ name: 'orders' }])

  useEffect(() => { void work.load().then(() => work.syncNow()) }, [work])

  const route = stack[stack.length - 1]
  const nav: Nav = {
    go: (r) => setStack((st) => [...st, r]),
    back: () => setStack((st) => (st.length > 1 ? st.slice(0, -1) : st)),
    home: () => setStack([{ name: 'orders' }]),
  }
  const order = 'orderId' in route ? state.day?.orders.find((o) => o.id === route.orderId) : undefined
  const props = { work, state, nav }

  let screen
  if ('orderId' in route && !order) screen = <OrdersScreen {...props} session={session} />
  else switch (route.name) {
    case 'orders': screen = <OrdersScreen {...props} session={session} />; break
    case 'sync': screen = <SyncScreen {...props} />; break
    case 'profile': screen = <ProfileScreen state={state} session={session} onLogout={onLogout} />; break
    case 'order': screen = <OrderScreen {...props} order={order!} />; break
    case 'stations': screen = <StationsScreen {...props} order={order!} />; break
    case 'inspect': screen = <InspectionScreen {...props} order={order!} stationId={route.stationId} />; break
    case 'products': screen = <ProductsScreen {...props} order={order!} />; break
    case 'closing': screen = <ClosingScreen {...props} order={order!} session={session} />; break
  }

  const tab = stack.length === 1 ? route.name : null
  const waiting = state.pending.length + state.photos.length
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{screen}</View>
      {tab && (
        <View style={st.tabs} accessibilityRole="tablist">
          {([['orders', 'Inicio'], ['sync', waiting ? `Sincronización (${waiting})` : 'Sincronización'], ['profile', 'Perfil']] as const)
            .map(([name, label]) => (
              <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: tab === name }}
                onPress={() => setStack([{ name } as Route])} style={st.tab}>
                <Text style={[st.tabText, tab === name && st.tabOn]}>{label}</Text>
              </Pressable>
            ))}
        </View>
      )}
    </View>
  )
}

/** El `sub` del JWT identifica al usuario; si no se puede leer, el nombre basta para separar colas. */
function subjectOf(session: Session): string {
  try {
    const part = session.accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return String(JSON.parse(atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), '='))).sub)
  } catch {
    return session.fullName
  }
}

const st = StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#e3ebe2', paddingBottom: 8 },
  tab: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.onSurfaceVariant },
  tabOn: { color: colors.primary, fontWeight: '800' },
})
