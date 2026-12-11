import { Text, View } from 'react-native'
import { firstName, type Session } from '../../../iam/domain/session'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import { Badge, Button, Card, CardTitle, Muted, Screen, s } from '../../../shared/ui'
import { colors } from '../../../theme'
import { dayLabel, techBrand, todayIso } from './format'
import { OrderCard } from './OrderCard'
import type { Nav } from './TechnicianApp'

const time = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) : 'nunca')

/** HU-TEC-002: inicio del técnico (Stitch "Inicio"): fecha, órdenes de hoy y estado de sincronización. */
export function OrdersScreen({ work, state, nav, session }: { work: FieldWork; state: FieldState; nav: Nav; session: Session }) {
  const today = todayIso()
  const orders = (state.day?.orders ?? []).filter((o) => o.status !== 'CANCELLED' && o.date >= today)
    .sort((a, b) => (a.date + a.slotStart).localeCompare(b.date + b.slotStart))
  const todays = orders.filter((o) => o.date === today)
  const later = orders.filter((o) => o.date > today)
  const waiting = state.pending.length + state.photos.length
  const offline = !!state.error

  return (
    <Screen title={`Hola, ${firstName(session.fullName)}`} onRefresh={async () => { await work.syncNow(); await work.refresh() }}
      brand={techBrand(state.day?.me?.code, session.fullName, 'Inicio', () => nav.tab('profile'))}>
      <Text style={{ color: colors.onSurfaceVariant, fontSize: 15 }}>{dayLabel(today).replace(/^./, (c) => c.toUpperCase())}</Text>
      {!state.day && <Muted>{state.syncing ? 'Descargando tus órdenes…' : 'Aún no hay órdenes descargadas. Conéctate y sincroniza.'}</Muted>}

      <Text style={s.h2}>Hoy · {todays.length} orden(es)</Text>
      {state.day && todays.length === 0 && <Muted>No tienes órdenes para hoy.</Muted>}
      {todays.map((o) => <OrderCard key={o.id} order={o} state={state} onOpen={() => nav.go({ name: 'order', orderId: o.id })} />)}

      {later.length > 0 && <Text style={s.h2}>Próximas</Text>}
      {later.map((o) => <OrderCard key={o.id} order={o} state={state} onOpen={() => nav.go({ name: 'order', orderId: o.id })} />)}

      <Card>
        <CardTitle icon={offline ? 'cloud-off-outline' : 'cloud-check-outline'}>Estado de sincronización</CardTitle>
        <Muted>{offline ? state.error! : waiting ? `${waiting} registro(s) esperan para enviarse.` : 'Todos los datos están sincronizados con la central.'}</Muted>
        <View style={[s.row, { backgroundColor: '#eef4fa', borderRadius: 10, padding: 10 }]}>
          <Badge label={offline ? 'Sin conexión' : 'En línea'} tone={offline ? 'error' : 'ok'} icon={offline ? 'wifi-off' : 'wifi'} />
          <Text style={{ color: colors.onSurfaceVariant, fontSize: 13 }}>Últ. vez: {time(state.lastSyncAt)}</Text>
        </View>
        <Button label={state.syncing ? 'Sincronizando…' : 'Sincronizar ahora'} variant="secondary" icon="sync"
          disabled={state.syncing} onPress={() => void work.syncNow()} />
      </Card>
    </Screen>
  )
}
