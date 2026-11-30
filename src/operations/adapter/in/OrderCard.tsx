import { Text, View } from 'react-native'
import type { FieldState } from '../../application/fieldWork'
import { effectiveStatus, workOf, type FieldOrder } from '../../domain/field'
import { Badge, Button, Card, Info, Label, Progress, s } from '../../../shared/ui'
import { colors } from '../../../theme'
import { dayLabel, hhmm, STATUS_ICON, STATUS_LABEL, STATUS_TONE, todayIso } from './format'

/** Tarjeta de orden como en "Mis órdenes" de Stitch: estado, hora, cliente, sede, tipo de servicio y acción. */
export function OrderCard({ order, state, onOpen }: { order: FieldOrder; state: FieldState; onOpen: () => void }) {
  const work = workOf(order.id, state.journal, state.photos)
  const status = effectiveStatus(order, work)
  const done = work.inspected.size + work.skipped.size
  const when = order.date === todayIso() ? `Hoy, ${hhmm(order.slotStart)} – ${hhmm(order.slotEnd)}` : `${dayLabel(order.date)}, ${hhmm(order.slotStart)}`
  const action = status === 'FINALIZED' ? 'Ver reporte' : status === 'IN_PROGRESS' ? 'Continuar servicio' : 'Ver detalles'
  return (
    <Card tone={status === 'IN_PROGRESS' ? 'active' : undefined}>
      <View style={s.row}>
        <Badge label={STATUS_LABEL[status]} tone={STATUS_TONE[status]} icon={STATUS_ICON[status]} />
        <Text style={{ color: colors.onSurfaceVariant, fontSize: 13, flexShrink: 1, textAlign: 'right' }}>{when}</Text>
      </View>
      <Text style={{ fontSize: 20, fontWeight: '700', color: colors.onSurface }}>{order.site.customerName}</Text>
      <Info icon="map-marker-outline">{order.site.siteName}</Info>
      <View style={{ flexDirection: 'row', gap: 12, backgroundColor: '#eef4fa', borderRadius: 12, padding: 12 }}>
        <View style={{ flex: 1.4, gap: 2 }}><Label>Tipo de servicio</Label><Text style={{ fontSize: 15, color: colors.onSurface }}>{order.serviceType}</Text></View>
        <View style={{ flex: 1, gap: 2 }}><Label>Orden</Label><Text style={{ fontSize: 15, fontWeight: '700', color: colors.onSurface }}>#{order.code}</Text></View>
      </View>
      {status === 'IN_PROGRESS' && <>
        <Progress done={done} total={order.scope.length} />
        <Text style={{ fontSize: 13, color: colors.onSurfaceVariant }}>{done} de {order.scope.length} estaciones</Text>
      </>}
      <Button label={action} variant={status === 'FINALIZED' ? 'secondary' : 'primary'} onPress={onOpen}
        icon={status === 'FINALIZED' ? 'file-document-outline' : status === 'IN_PROGRESS' ? 'play' : 'eye-outline'} />
    </Card>
  )
}
