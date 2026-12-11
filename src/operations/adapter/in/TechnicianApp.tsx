import { randomUUID } from 'expo-crypto'
import { useEffect, useMemo, useState } from 'react'
import { View } from 'react-native'
import type { Session } from '../../../iam/domain/session'
import { TabBar } from '../../../shared/ui'
import { FieldWork, useFieldState } from '../../application/fieldWork'
import { trackedOrder } from '../../domain/field'
import { asyncStorageKv } from '../out/asyncStorageKv'
import { httpFieldApi, httpLocationApi } from '../out/httpFieldApi'
import { useLiveLocation } from './liveLocation'
import { discardPhoto } from '../out/photoFiles'
import { MyOrdersScreen } from './MyOrdersScreen'
import { PhotosScreen } from './PhotosScreen'
import { ClosingScreen } from './ClosingScreen'
import { InspectionScreen } from './InspectionScreen'
import { OrderScreen } from './OrderScreen'
import { OrdersScreen } from './OrdersScreen'
import { ProductsScreen } from './ProductsScreen'
import { ChangePasswordScreen } from '../../../iam/adapter/in/ChangePasswordScreen'
import { changePassword } from '../../../iam/adapter/out/httpChangePassword'
import { ProfileScreen } from './ProfileScreen'
import { StationsScreen } from './StationsScreen'
import { SyncScreen } from './SyncScreen'

export type Route =
  | { name: 'orders' } | { name: 'myorders' } | { name: 'sync' } | { name: 'profile' } | { name: 'password' }
  | { name: 'photos'; orderId: string; stationId: string | null }
  | { name: 'order'; orderId: string } | { name: 'stations'; orderId: string }
  | { name: 'inspect'; orderId: string; stationId: string }
  | { name: 'products'; orderId: string } | { name: 'closing'; orderId: string }

export interface Nav { go: (r: Route) => void; back: () => void; home: () => void; tab: (name: TabName) => void }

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
  const locationApi = useMemo(() => httpLocationApi(session.accessToken), [session])
  const sharing = useLiveLocation(locationApi, state.day ? trackedOrder(state.day.orders, state.journal) : null)
  const [stack, setStack] = useState<Route[]>([{ name: 'orders' }])

  useEffect(() => { void work.load().then(() => work.syncNow()) }, [work])

  const route = stack[stack.length - 1]
  const nav: Nav = {
    go: (r) => setStack((st) => [...st, r]),
    back: () => setStack((st) => (st.length > 1 ? st.slice(0, -1) : st)),
    home: () => setStack([{ name: 'orders' }]),
    tab: (name) => setStack([{ name }]),
  }
  const order = 'orderId' in route ? state.day?.orders.find((o) => o.id === route.orderId) : undefined
  const props = { work, state, nav }

  let screen
  if ('orderId' in route && !order) screen = <OrdersScreen {...props} session={session} />
  else switch (route.name) {
    case 'orders': screen = <OrdersScreen {...props} session={session} />; break
    case 'myorders': screen = <MyOrdersScreen {...props} session={session} />; break
    case 'photos': screen = <PhotosScreen {...props} order={order!} stationId={route.stationId} />; break
    case 'sync': screen = <SyncScreen {...props} session={session} />; break
    case 'profile': screen = <ProfileScreen state={state} session={session} onLogout={onLogout} onChangePassword={() => nav.go({ name: 'password' })} />; break
    case 'password': screen = <ChangePasswordScreen fullName={session.fullName} onBack={nav.back}
      onChange={(current, next) => changePassword(session.accessToken, current, next)} />; break
    case 'order': screen = <OrderScreen {...props} order={order!} sharing={sharing} />; break
    case 'stations': screen = <StationsScreen {...props} order={order!} />; break
    case 'inspect': screen = <InspectionScreen {...props} order={order!} stationId={route.stationId} />; break
    case 'products': screen = <ProductsScreen {...props} order={order!} />; break
    case 'closing': screen = <ClosingScreen {...props} order={order!} session={session} />; break
  }

  // La barra inferior se ve en todas las pantallas (Stitch); resalta la pestaña de la que se partió.
  const tab = stack[0].name as TabName
  const waiting = state.pending.length + state.photos.length
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{screen}</View>
      <TabBar<TabName> active={tab} onChange={(name) => setStack([{ name }])} tabs={[
        { name: 'orders', label: 'Inicio', icon: 'home-outline' },
        { name: 'myorders', label: 'Mis órdenes', icon: 'clipboard-text-outline' },
        { name: 'sync', label: 'Sincronización', icon: 'sync', badge: waiting },
        { name: 'profile', label: 'Perfil', icon: 'account-outline' },
      ]} />
    </View>
  )
}

export type TabName = 'orders' | 'myorders' | 'sync' | 'profile'

/** El `sub` del JWT identifica al usuario; si no se puede leer, el nombre basta para separar colas. */
function subjectOf(session: Session): string {
  try {
    const part = session.accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return String(JSON.parse(atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), '='))).sub)
  } catch {
    return session.fullName
  }
}
