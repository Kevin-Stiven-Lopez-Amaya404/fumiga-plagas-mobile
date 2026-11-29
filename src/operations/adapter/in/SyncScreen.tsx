import { Text } from 'react-native'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import { SYNC_LABEL } from '../../domain/field'
import { Badge, Button, Card, Label, Muted, Screen, s } from '../../../shared/ui'
import { colors } from '../../../theme'
import type { Nav } from './TechnicianApp'

const time = (iso: string | null) => (iso ? new Date(iso).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' }) : 'nunca')

/** ADR-003: estado de la cola sin conexión. */
export function SyncScreen({ work, state }: { work: FieldWork; state: FieldState; nav: Nav }) {
  const codeOf = (orderId: string) => state.day?.orders.find((o) => o.id === orderId)?.code ?? 'orden'
  const pendingItems = state.journal.filter((i) => state.pending.includes(i.clientId))
  const waiting = pendingItems.length + state.photos.length

  return (
    <Screen title="Sincronización" subtitle={`Última: ${time(state.lastSyncAt)}`}
      footer={<Button label={state.syncing ? 'Sincronizando…' : 'Sincronizar ahora'} disabled={state.syncing} onPress={() => void work.syncNow()} />}>
      <Card>
        {waiting === 0
          ? <Badge label="Todo enviado" tone="ok" />
          : <Badge label={`${waiting} por enviar`} tone="warn" />}
        {state.error && <Text style={{ color: colors.error }}>{state.error}</Text>}
        <Muted>Órdenes descargadas: {time(state.downloadedAt)}</Muted>
        <Muted>Lo que registras se guarda en el teléfono y se envía apenas haya señal.</Muted>
      </Card>

      {pendingItems.length > 0 && (
        <Card>
          <Label>Pendientes</Label>
          {pendingItems.map((i) => <Muted key={i.clientId}>• {SYNC_LABEL[i.type]} · {codeOf(i.orderId)}</Muted>)}
        </Card>
      )}
      {state.photos.length > 0 && <Card><Label>Fotos pendientes</Label><Muted>{state.photos.length} foto(s)</Muted></Card>}

      {state.rejected.length > 0 && (
        <Card>
          <Text style={[s.h2, { color: colors.error }]}>No aceptado por el servidor</Text>
          {state.rejected.map((r, i) => <Muted key={i}>• {r.what} · {codeOf(r.orderId)}: {r.reason}</Muted>)}
          <Muted>Corrígelo en la orden y vuelve a registrarlo.</Muted>
          <Button label="Entendido" variant="secondary" onPress={() => void work.dismissRejected()} />
        </Card>
      )}
    </Screen>
  )
}
