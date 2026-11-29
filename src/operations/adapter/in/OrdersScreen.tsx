import { Text, View } from 'react-native'
import { firstName, type Session } from '../../../iam/domain/session'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import { effectiveStatus, workOf, type FieldOrder } from '../../domain/field'
import { Badge, Button, Card, Muted, Screen, s } from '../../../shared/ui'
import { dayLabel, hhmm, STATUS_LABEL, STATUS_TONE, todayIso } from './format'
import type { Nav } from './TechnicianApp'

/** HU-TEC-002: inicio del técnico con sus órdenes de hoy y mañana. */
export function OrdersScreen({ work, state, nav, session }: { work: FieldWork; state: FieldState; nav: Nav; session: Session }) {
  const today = todayIso()
  const orders = (state.day?.orders ?? []).filter((o) => o.status !== 'CANCELLED')
    .sort((a, b) => (a.date + a.slotStart).localeCompare(b.date + b.slotStart))
  const todays = orders.filter((o) => o.date === today)
  const later = orders.filter((o) => o.date > today)
  const waiting = state.pending.length + state.photos.length

  return (
    <Screen title={`Hola, ${firstName(session.fullName)}`} subtitle={dayLabel(today)}>
      {(waiting > 0 || state.error) && (
        <Card onPress={() => nav.go({ name: 'sync' })} accessibilityLabel="Ver sincronización">
          {waiting > 0 && <Text style={s.h2}>{waiting} registro(s) por enviar</Text>}
          {state.error && <Muted>{state.error}</Muted>}
        </Card>
      )}
      {!state.day && <Muted>{state.syncing ? 'Descargando tus órdenes…' : 'Aún no hay órdenes descargadas. Conéctate y sincroniza.'}</Muted>}

      <Text style={s.h2}>Hoy · {todays.length} orden(es)</Text>
      {state.day && todays.length === 0 && <Muted>No tienes órdenes para hoy.</Muted>}
      {todays.map((o) => <OrderCard key={o.id} order={o} state={state} onPress={() => nav.go({ name: 'order', orderId: o.id })} />)}

      {later.length > 0 && <Text style={s.h2}>Próximas</Text>}
      {later.map((o) => <OrderCard key={o.id} order={o} state={state} onPress={() => nav.go({ name: 'order', orderId: o.id })} />)}

      <Button label={state.syncing ? 'Sincronizando…' : 'Actualizar'} variant="secondary" disabled={state.syncing}
        onPress={() => void work.syncNow()} />
    </Screen>
  )
}

function OrderCard({ order, state, onPress }: { order: FieldOrder; state: FieldState; onPress: () => void }) {
  const work = workOf(order.id, state.journal, state.photos)
  const status = effectiveStatus(order, work)
  const done = work.inspected.size + work.skipped.size
  return (
    <Card onPress={onPress} accessibilityLabel={`Orden ${order.code}, ${order.site.customerName}`}>
      <View style={s.row}>
        <Text style={s.h2}>{hhmm(order.slotStart)}–{hhmm(order.slotEnd)} · {order.code}</Text>
        <Badge label={STATUS_LABEL[status]} tone={STATUS_TONE[status]} />
      </View>
      <Text style={{ fontSize: 16, fontWeight: '600' }}>{order.site.customerName}</Text>
      <Muted>{order.site.siteName} · {order.site.siteAddress}</Muted>
      {order.date !== todayIso() && <Muted>{dayLabel(order.date)}</Muted>}
      {status === 'IN_PROGRESS' && <Muted>{done} de {order.scope.length} estaciones</Muted>}
    </Card>
  )
}
