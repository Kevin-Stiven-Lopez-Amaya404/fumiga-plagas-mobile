import { CameraView, useCameraPermissions } from 'expo-camera'
import { useRef, useState } from 'react'
import { Text, View } from 'react-native'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import { findStation, STATION_LABEL, workOf, type FieldOrder } from '../../domain/field'
import { Badge, Button, Card, Icon, Info, Input, Label, Muted, Progress, Screen, s } from '../../../shared/ui'
import { colors } from '../../../theme'
import type { Nav } from './TechnicianApp'

/** HU-TEC-004: recorrido de estaciones. Se llega a cada una escaneando su QR, o con su código si el QR está dañado. */
export function StationsScreen({ state, nav, order }: { work: FieldWork; state: FieldState; nav: Nav; order: FieldOrder }) {
  const progress = workOf(order.id, state.journal, state.photos)
  const [scanning, setScanning] = useState(false)
  const [code, setCode] = useState('')
  const [notFound, setNotFound] = useState<string | null>(null)
  const done = progress.inspected.size + progress.skipped.size

  function open(value: string) {
    const station = findStation(order, value)
    if (!station) { setNotFound(`"${value}" no es una estación de esta orden`); return }
    setNotFound(null)
    setScanning(false)
    setCode('')
    nav.go({ name: 'inspect', orderId: order.id, stationId: station.stationId })
  }

  if (scanning) return <QrScanner onScanned={open} onCancel={() => setScanning(false)} />

  // Hora de la última inspección de cada estación (lo que registró el técnico en el teléfono).
  const timeOf = new Map(state.journal.filter((i) => i.orderId === order.id && i.type === 'INSPECTION')
    .map((i) => [String(i.payload.stationId), new Date(i.deviceTime).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })]))
  const next = order.scope.find((x) => !progress.inspected.has(x.stationId) && !progress.skipped.has(x.stationId))
  const zoneSummary = (zone: string) => {
    const inZone = order.scope.filter((x) => x.zone === zone)
    const done = inZone.filter((x) => progress.inspected.has(x.stationId) || progress.skipped.has(x.stationId)).length
    return `${zone} · ${done} de ${inZone.length}`
  }
  const me = state.day?.me

  return (
    <Screen title={`Orden ${order.code}`} subtitle={`${order.site.customerName} (${order.site.siteName})`} onBack={nav.back}
      footer={<Button label="Siguiente: productos aplicados" icon="flask-outline" variant={done === order.scope.length ? 'primary' : 'secondary'}
        onPress={() => nav.go({ name: 'products', orderId: order.id })} />}>
      <Card>
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            {me && <Info icon="card-account-details-outline">Téc. {me.fullName} ({me.code})</Info>}
            <Text style={[s.h2, { fontSize: 20 }]}>Progreso de estaciones</Text>
            <Muted>{done} de {order.scope.length} completadas ({Math.round((done / Math.max(1, order.scope.length)) * 100)}%)</Muted>
          </View>
          <Text style={{ fontSize: 30, fontWeight: '800', color: colors.accent }}>{done}/{order.scope.length}</Text>
        </View>
        <Progress done={done} total={order.scope.length} />
      </Card>

      <Button label="Escanear QR de la estación" icon="qrcode-scan" onPress={() => setScanning(true)} />
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <Input label="¿QR dañado? Escribe el código" value={code} onChangeText={setCode} placeholder="EC-01"
            autoCapitalize="characters" onSubmitEditing={() => code && open(code)} />
        </View>
        <View style={{ width: 96 }}><Button label="Abrir" variant="secondary" disabled={!code} onPress={() => open(code)} /></View>
      </View>
      {notFound && <Text style={{ color: colors.error }}>{notFound}</Text>}

      <Label>Lista de estaciones</Label>
      {order.scope.map((st, i) => {
        // Cliente 2026-12-12: zonas. Título cuando cambia la zona (sin reordenar: "Siguiente" sigue el orden de la orden).
        const zoneTitle = st.zone && st.zone !== order.scope[i - 1]?.zone ? zoneSummary(st.zone) : null
        const skipped = progress.skipped.get(st.stationId)
        const inspected = progress.inspected.has(st.stationId)
        const isNext = next?.stationId === st.stationId
        return (
          <View key={st.stationId} style={{ gap: 8 }}>
          {zoneTitle && <Text style={[s.h2, { marginTop: 8 }]}>{zoneTitle}</Text>}
          <Card tone={isNext ? 'active' : undefined} onPress={() => open(st.qrCode)} accessibilityLabel={`Estación ${st.code}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
                backgroundColor: inspected ? colors.accentSoft : isNext ? colors.primary : skipped ? '#fff1c2' : '#eef4fa' }}>
                {inspected ? <Icon name="check" color={colors.accent} size={24} />
                  : isNext ? <Icon name="play" color="#fff" size={24} />
                  : skipped ? <Icon name="alert-outline" color="#7a5a00" size={22} />
                  : <Text style={{ fontWeight: '700', color: colors.onSurfaceVariant }}>{String(i + 1).padStart(2, '0')}</Text>}
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[s.h2, isNext && { color: colors.primary }]}>Estación {st.code}</Text>
                <Badge label={STATION_LABEL[st.type]} />
                {skipped && <Muted>No inspeccionada: {skipped}</Muted>}
              </View>
              {inspected && timeOf.get(st.stationId) ? <Badge label={timeOf.get(st.stationId)!} />
                : isNext ? <Badge label="Siguiente" tone="ok" /> : null}
            </View>
          </Card>
          </View>
        )
      })}
    </Screen>
  )
}

function QrScanner({ onScanned, onCancel }: { onScanned: (value: string) => void; onCancel: () => void }) {
  const [permission, requestPermission] = useCameraPermissions()
  const handled = useRef(false) // la cámara reporta el mismo QR varias veces por segundo

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {permission?.granted ? (
        <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => { if (!handled.current) { handled.current = true; onScanned(data) } }} />
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
          <Text style={{ color: '#fff', fontSize: 16 }}>Para escanear el QR de la estación, la app necesita la cámara.</Text>
          <Button label="Permitir cámara" onPress={() => void requestPermission()} />
        </View>
      )}
      <View style={{ padding: 16, paddingBottom: 32 }}><Button label="Cancelar" variant="secondary" onPress={onCancel} /></View>
    </View>
  )
}
