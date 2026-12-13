import { useState } from 'react'
import { Text } from 'react-native'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import { CONTROL_TYPE, workOf, type FieldOrder } from '../../domain/field'
import { Badge, Button, Card, Choice, Input, Label, Muted, Screen, s } from '../../../shared/ui'
import { colors } from '../../../theme'
import type { Nav } from './TechnicianApp'

/** HU-TEC-007: productos aplicados con lote (RN-OPS-07: lote vigente, descuenta stock). */
export function ProductsScreen({ work, state, nav, order }: { work: FieldWork; state: FieldState; nav: Nav; order: FieldOrder }) {
  const progress = workOf(order.id, state.journal, state.photos)
  const lots = (state.day?.lots ?? []).filter((l) => l.expiresOn >= order.date && l.stock > 0)
  const [lotId, setLotId] = useState(lots[0]?.lotId ?? '')
  const [quantity, setQuantity] = useState('')
  const [area, setArea] = useState('')
  // FMP-SST-F-037: organismo objetivo, método y tipo de control (el método y el tipo se conservan para la siguiente)
  const [targetPest, setTargetPest] = useState('')
  const [method, setMethod] = useState('Aspersión')
  const [controlType, setControlType] = useState<keyof typeof CONTROL_TYPE>('CHEMICAL')
  const lot = lots.find((l) => l.lotId === lotId)
  const qty = Number(quantity.replace(',', '.'))
  const error = !quantity ? null
    : !(qty > 0) ? 'La cantidad debe ser mayor a cero'
    : lot && qty > lot.stock ? `El lote solo tiene ${lot.stock} ${lot.unit}`
    : null

  async function add() {
    await work.record('APPLICATION', order.id, { lotId, quantity: qty, area: area.trim() || null, targetPest: targetPest.trim() || null,
      method: method.trim() || null, controlType })
    setQuantity('')
    setArea('')
    setTargetPest('')
  }

  const lotName = (id: string) => {
    const l = state.day?.lots.find((x) => x.lotId === id)
    return l ? `${l.productName} · lote ${l.lotNumber}` : 'Lote'
  }

  return (
    <Screen title="Productos aplicados" subtitle={order.code} onBack={nav.back}
      footer={<Button label="Siguiente: firmas y cierre" onPress={() => nav.go({ name: 'closing', orderId: order.id })} />}>
      {order.plannedProducts.length > 0 && (
        <Card>
          <Label>Previstos para esta orden</Label>
          {order.plannedProducts.map((p) => <Muted key={p.productId}>{p.name}{p.dose ? ` · ${p.dose}` : ''}</Muted>)}
        </Card>
      )}

      {progress.applications.length > 0 && (
        <Card>
          <Label>Registrados</Label>
          {progress.applications.map((a, i) => {
            const l = state.day?.lots.find((x) => x.lotId === a.lotId)
            return <Text key={i} style={{ fontSize: 15 }}>• {lotName(a.lotId)}: {a.quantity} {l?.unit ?? ''}{a.area ? ` · ${a.area}` : ''}</Text>
          })}
        </Card>
      )}
      {progress.noApplication && progress.applications.length === 0 && <Badge label="Marcado: sin aplicación" tone="ok" />}

      <Card>
        <Text style={s.h2}>Agregar aplicación</Text>
        {lots.length === 0 ? <Muted>No hay lotes vigentes con stock. Avisa al administrador.</Muted> : <>
          <Choice label="Producto y lote" value={lotId} onChange={setLotId}
            options={lots.map((l) => ({ value: l.lotId, label: `${l.productName} · ${l.lotNumber} (${l.stock} ${l.unit})` }))} />
          {lot && <Muted>{lot.registryNumber} · vence {lot.expiresOn}</Muted>}
          <Input label={`Cantidad${lot ? ` (${lot.unit})` : ''}`} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
          <Input label="Sitio de aplicación (opcional)" value={area} onChangeText={setArea} placeholder="Ej.: áreas totales, perímetro" />
          <Input label="Organismo objetivo" value={targetPest} onChangeText={setTargetPest} placeholder="Ej.: roedores, moscas" />
          <Input label="Método de aplicación" value={method} onChangeText={setMethod} placeholder="Ej.: aspersión, cebo" />
          <Choice label="Tipo de control" value={controlType} onChange={setControlType}
            options={Object.entries(CONTROL_TYPE).map(([value, label]) => ({ value: value as keyof typeof CONTROL_TYPE, label }))} />
          {error && <Text style={{ color: colors.error }}>{error}</Text>}
          <Button label="Agregar" disabled={!lotId || !quantity || !!error} onPress={() => void add()} />
        </>}
      </Card>

      {progress.applications.length === 0 && !progress.noApplication && (
        <Button label="No se aplicó ningún producto" variant="secondary" onPress={() => void work.record('NO_APPLICATION', order.id)} />
      )}
    </Screen>
  )
}
