import { useMemo, useState } from 'react'
import { View } from 'react-native'
import type { Session } from '../../../iam/domain/session'
import { TabBar } from '../../../shared/ui'
import { useLoad } from '../../../shared/useLoad'
import type { Alert, ServiceOrder } from '../../domain/portal'
import { ChangePasswordScreen } from '../../../iam/adapter/in/ChangePasswordScreen'
import { changePassword } from '../../../iam/adapter/out/httpChangePassword'
import { httpPortalApi } from '../out/httpPortalApi'
import {
  AccountScreen, AlertsScreen, CertificatesScreen, HomeScreen, IndicatorsScreen, RequestScreen, RescheduleScreen, ServiceScreen, ServicesScreen,
  TrackingScreen,
} from './CustomerScreens'

export type CustomerTab = 'home' | 'services' | 'certificates' | 'alerts' | 'account'
export type CustomerRoute =
  | { name: CustomerTab } | { name: 'service'; id: string } | { name: 'request'; about?: Alert } | { name: 'indicators' } | { name: 'password' }
  | { name: 'reschedule'; order: ServiceOrder }
  | { name: 'tracking'; order: { id: string; code: string; siteName: string } }

export interface CustomerNav { go: (r: CustomerRoute) => void; back: () => void; tab: (t: CustomerTab) => void }

/** Portal del cliente en la app (Stitch, fila 3): HU-CLI-001…007. Todo limitado a su empresa (RN-IAM-02). */
export function CustomerApp({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const api = useMemo(() => httpPortalApi(session.accessToken), [session])
  const [stack, setStack] = useState<CustomerRoute[]>([{ name: 'home' }])
  const alerts = useLoad(() => api.alerts(), [api, stack[0].name])
  const route = stack[stack.length - 1]
  const nav: CustomerNav = {
    go: (r) => setStack((s) => [...s, r]),
    back: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)),
    tab: (t) => setStack([{ name: t }]),
  }
  const props = { api, nav, session }

  let screen
  switch (route.name) {
    case 'home': screen = <HomeScreen {...props} />; break
    case 'services': screen = <ServicesScreen {...props} />; break
    case 'service': screen = <ServiceScreen api={api} nav={nav} id={route.id} />; break
    case 'certificates': screen = <CertificatesScreen {...props} />; break
    case 'alerts': screen = <AlertsScreen {...props} />; break
    case 'tracking': screen = <TrackingScreen api={api} nav={nav} order={route.order} />; break
    case 'reschedule': screen = <RescheduleScreen api={api} nav={nav} order={route.order} />; break
    case 'indicators': screen = <IndicatorsScreen api={api} nav={nav} />; break
    case 'request': screen = <RequestScreen api={api} nav={nav} about={route.about} />; break
    case 'account': screen = <AccountScreen api={api} session={session} onLogout={onLogout} onChangePassword={() => nav.go({ name: 'password' })} />; break
    case 'password': screen = <ChangePasswordScreen fullName={session.fullName} onBack={nav.back}
      onChange={(current, next) => changePassword(session.accessToken, current, next)} />; break
  }

  const openAlerts = (alerts.data ?? []).filter((a) => a.status !== 'RESOLVED').length
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{screen}</View>
      <TabBar<CustomerTab> active={stack[0].name as CustomerTab} onChange={nav.tab} tabs={[
        { name: 'home', label: 'Inicio', icon: 'home-outline' },
        { name: 'services', label: 'Servicios', icon: 'bug-check-outline' },
        { name: 'certificates', label: 'Reportes', icon: 'file-document-outline' },
        { name: 'alerts', label: 'Alertas', icon: 'bell-outline', badge: openAlerts },
        { name: 'account', label: 'Perfil', icon: 'account-outline' },
      ]} />
    </View>
  )
}
