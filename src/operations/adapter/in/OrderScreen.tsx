import { Linking, Text, View } from 'react-native'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import { effectiveStatus, missingToFinalize, STATION_LABEL, workOf, type FieldOrder, type StationType } from '../../domain/field'
import { Badge, Button, Card, Label, Muted, Screen, s } from '../../../shared/ui'
import { dayLabel, hhmm, STATUS_LABEL, STATUS_TONE } from './format'
import type { Nav } from './TechnicianApp'

/** HU-TEC-003: detalle de la orden e "Iniciar servicio". */
export function OrderScreen({ work, state, nav, order }: { work: FieldWork; state: FieldState; nav: Nav; order: FieldOrder }) {
  const progress = workOf(order.id, state.journal, state.photos)
  const status = effectiveStatus(order, progress)
  const done = progress.inspected.size + progress.skipped.size
  const missing = missingToFinalize(order, progress)
  const byType = (['EC', 'UV', 'TP'] as StationType[])
    .map((t) => [t, order.scope.filter((x) => x.type === t).length] as const).filter(([, n]) => n > 0)

  async function start() {
    await work.record('START', order.id)
    nav.go({ name: 'stations', orderId: order.id })
  }

  const footer = status === 'SCHEDULED' || status === 'EN_ROUTE'
    ? <Button label="Iniciar servicio" onPress={() => void start()} />
    : status === 'IN_PROGRESS'
      ? <>
          <Button label={`Estaciones (${done}/${order.scope.length})`} onPress={() => nav.go({ name: 'stations', orderId: order.id })} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button label="Productos" variant="secondary" onPress={() => nav.go({ name: 'products', orderId: order.id })} /></View>
            <View style={{ flex: 1 }}><Button label="Firmas y cierre" variant="secondary" onPress={() => nav.go({ name: 'closing', orderId: order.id })} /></View>
          </View>
        </>
      : undefined

  return (
    <Screen title={`Orden ${order.code}`} subtitle={`${dayLabel(order.date)} · ${hhmm(order.slotStart)}–${hhmm(order.slotEnd)}`}
      onBack={nav.back} footer={footer}>
      <Badge label={STATUS_LABEL[status]} tone={STATUS_TONE[status]} />
      <Card>
        <Text style={s.h2}>{order.site.customerName}</Text>
        <Muted>{order.site.siteName}</Muted>
        <Muted>{order.site.siteAddress}</Muted>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          {order.site.contactPhone && (
            <View style={{ flex: 1 }}>
              <Button label={`Llamar a ${order.site.contactName?.split(' ')[0] ?? 'contacto'}`} variant="secondary"
                onPress={() => void Linking.openURL(`tel:${order.site.contactPhone!.replace(/\s/g, '')}`)} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Button label="Cómo llegar" variant="secondary"
              onPress={() => void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.site.siteAddress)}`)} />
          </View>
        </View>
      </Card>

      <Card>
        <Label>Servicio</Label>
        <Text style={{ fontSize: 16 }}>{order.serviceType}</Text>
        <Label>Estaciones · {order.scope.length}</Label>
        {byType.map(([t, n]) => <Muted key={t}>{n} × {t} · {STATION_LABEL[t]}</Muted>)}
      </Card>

      {(state.day?.ppe?.[order.id]?.length ?? 0) > 0 && (
        <Card>
          <Label>EPP obligatorio</Label>
          {state.day!.ppe![order.id].map((p) => <Muted key={p}>• {p}</Muted>)}
        </Card>
      )}

      {order.plannedProducts.length > 0 && (
        <Card>
          <Label>Productos previstos</Label>
          {order.plannedProducts.map((p) => <Muted key={p.productId}>{p.name}{p.dose ? ` · ${p.dose}` : ''}</Muted>)}
        </Card>
      )}

      {status === 'IN_PROGRESS' && missing.length > 0 && (
        <Card>
          <Label>Para cerrar falta</Label>
          {missing.map((m) => <Muted key={m}>• {m}</Muted>)}
        </Card>
      )}
    </Screen>
  )
}
