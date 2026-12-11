import { Text, View } from 'react-native'
import type { Session } from '../../../iam/domain/session'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import { Badge, Button, Card, CardTitle, Icon, Info, Muted, Screen, s } from '../../../shared/ui'
import { colors } from '../../../theme'
import { techBrand } from './format'
import type { Nav } from './TechnicianApp'

const time = (iso: string | null) => (iso ? new Date(iso).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' }) : 'nunca')

/** ADR-003 (Stitch "Sincronización"): qué falta por subir, agrupado por orden. */
export function SyncScreen({ work, state, nav, session }: { work: FieldWork; state: FieldState; nav: Nav; session: Session }) {
  const offline = !!state.error
  const pendingItems = state.journal.filter((i) => state.pending.includes(i.clientId))
  const orderIds = [...new Set([...pendingItems.map((i) => i.orderId), ...state.photos.map((p) => p.orderId)])]
  const orderOf = (id: string) => state.day?.orders.find((o) => o.id === id)

  return (
    <Screen title="Sincronización" onRefresh={async () => { await work.syncNow(); await work.refresh() }} brand={techBrand(state.day?.me?.code, session.fullName, 'Sincronización', () => nav.tab('profile'))}
      footer={<Button label={state.syncing ? 'Sincronizando…' : offline ? 'Reintentar conexión y subir' : 'Sincronizar ahora'} icon="sync"
        disabled={state.syncing} onPress={() => void work.syncNow()} />}>
      {offline ? (
        <Card tone="alert">
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Icon name="cloud-off-outline" size={32} color={colors.error} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[s.h2, { color: colors.error, fontSize: 19 }]}>Sin conexión</Text>
              <Text style={{ color: colors.error }}>No te preocupes: tus registros, estaciones y fotos quedan guardados en este teléfono y se suben solos cuando vuelva la señal.</Text>
            </View>
          </View>
        </Card>
      ) : (
        <Card>
          <CardTitle icon="cloud-check-outline" right={<Badge label="En línea" tone="ok" icon="wifi" />}>Conectado</CardTitle>
          <Muted>Última sincronización: {time(state.lastSyncAt)}</Muted>
          <Muted>Órdenes descargadas: {time(state.downloadedAt)}</Muted>
        </Card>
      )}

      <Text style={s.h2}>Pendientes por subir ({orderIds.length})</Text>
      {orderIds.length === 0 && <Badge label="Todo enviado" tone="ok" icon="check-circle-outline" />}
      {orderIds.map((id) => {
        const o = orderOf(id)
        const items = pendingItems.filter((i) => i.orderId === id)
        const inspections = items.filter((i) => i.type === 'INSPECTION' || i.type === 'SKIP_STATION').length
        const photos = state.photos.filter((p) => p.orderId === id).length
        const closing = items.some((i) => i.type === 'FINALIZE' || i.type === 'SIGNATURE')
        return (
          <Card key={id}>
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.accent, fontWeight: '700' }}>{o?.code ?? 'Orden'}</Text>
                <Text style={s.h2}>{o?.site.customerName ?? ''}</Text>
              </View>
              <Badge label={state.syncing ? 'Subiendo' : 'En cola'} />
            </View>
            {o && <Info icon="map-marker-outline">{o.site.siteName}</Info>}
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {inspections > 0 && <Badge label={`${inspections} estación(es)`} tone="info" icon="bug-outline" />}
              {photos > 0 && <Badge label={`${photos} foto(s)`} tone="info" icon="camera-outline" />}
              {closing && <Badge label="Cierre de orden" tone="info" icon="clipboard-check-outline" />}
              {items.length - inspections - (closing ? 1 : 0) > 0 && <Badge label="Otros registros" />}
            </View>
          </Card>
        )
      })}

      {state.rejected.length > 0 && (
        <Card tone="alert">
          <Text style={[s.h2, { color: colors.error }]}>No aceptado por el servidor</Text>
          {state.rejected.map((r, i) => <Muted key={i}>• {r.what} · {orderOf(r.orderId)?.code ?? 'orden'}: {r.reason}</Muted>)}
          <Muted>Corrígelo en la orden y vuelve a registrarlo.</Muted>
          <Button label="Entendido" variant="secondary" onPress={() => void work.dismissRejected()} />
        </Card>
      )}
    </Screen>
  )
}
