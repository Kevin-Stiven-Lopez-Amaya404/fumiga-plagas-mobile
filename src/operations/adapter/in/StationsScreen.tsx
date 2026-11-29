import { CameraView, useCameraPermissions } from 'expo-camera'
import { useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import { findStation, STATION_LABEL, workOf, type FieldOrder } from '../../domain/field'
import { Badge, Button, Card, Input, Muted, Screen, s } from '../../../shared/ui'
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

  return (
    <Screen title="Estaciones" subtitle={`${order.code} · ${order.site.siteName}`} onBack={nav.back}
      footer={<Button label="Siguiente: productos aplicados" variant={done === order.scope.length ? 'primary' : 'secondary'}
        onPress={() => nav.go({ name: 'products', orderId: order.id })} />}>
      <View style={st.bar} accessibilityLabel={`${done} de ${order.scope.length} estaciones`}>
        <View style={[st.fill, { width: `${(done / Math.max(1, order.scope.length)) * 100}%` }]} />
      </View>
      <Text style={s.h2}>{done} de {order.scope.length} estaciones</Text>

      <Button label="Escanear QR de la estación" onPress={() => setScanning(true)} />
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <Input label="¿QR dañado? Escribe el código" value={code} onChangeText={setCode} placeholder="EC-01"
            autoCapitalize="characters" onSubmitEditing={() => code && open(code)} />
        </View>
        <View style={{ width: 96 }}><Button label="Abrir" variant="secondary" disabled={!code} onPress={() => open(code)} /></View>
      </View>
      {notFound && <Text style={{ color: colors.error }}>{notFound}</Text>}

      {order.scope.map((st) => {
        const skipped = progress.skipped.get(st.stationId)
        const inspected = progress.inspected.has(st.stationId)
        return (
          <Card key={st.stationId} onPress={() => open(st.qrCode)} accessibilityLabel={`Estación ${st.code}`}>
            <View style={s.row}>
              <Text style={s.h2}>{st.code}</Text>
              <Badge label={inspected ? 'Inspeccionada' : skipped ? 'Sin inspeccionar' : 'Pendiente'}
                tone={inspected ? 'ok' : skipped ? 'warn' : 'neutral'} />
            </View>
            <Muted>{STATION_LABEL[st.type]}{st.zone ? ` · ${st.zone}` : ''}</Muted>
            {skipped && <Muted>Motivo: {skipped}</Muted>}
          </Card>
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

const st = StyleSheet.create({
  bar: { height: 10, borderRadius: 5, backgroundColor: '#dfe8df', overflow: 'hidden' },
  fill: { height: 10, backgroundColor: colors.primary },
})
