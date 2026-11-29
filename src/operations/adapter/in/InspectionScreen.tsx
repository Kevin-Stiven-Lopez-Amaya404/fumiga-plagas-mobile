import { useState } from 'react'
import { Text } from 'react-native'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import {
  BAIT_LEVELS, COUNTERS, inspectionDefaults, LAMP_STATUS, STATION_LABEL, STATION_STATUS, totalCaptures,
  type FieldOrder, type InspectionData,
} from '../../domain/field'
import { Button, Card, Choice, Counter, Input, Muted, Screen, Toggle, s } from '../../../shared/ui'
import { colors } from '../../../theme'
import type { Nav } from './TechnicianApp'
import { takePhoto } from './takePhoto'

/** HU-TEC-005: registro de inspección según el tipo de estación (RN-OPS-05). */
export function InspectionScreen({ work, state, nav, order, stationId }: {
  work: FieldWork; state: FieldState; nav: Nav; order: FieldOrder; stationId: string
}) {
  const station = order.scope.find((x) => x.stationId === stationId)!
  // Si ya se inspeccionó, se abre con lo registrado para corregirlo.
  const previous = [...state.journal].reverse()
    .find((i) => i.orderId === order.id && i.type === 'INSPECTION' && i.payload.stationId === stationId)?.payload
  const [data, setData] = useState<InspectionData>((previous?.data as InspectionData) ?? inspectionDefaults(station.type))
  const [observation, setObservation] = useState((previous?.observation as string) ?? '')
  const [skipping, setSkipping] = useState(false)
  const [reason, setReason] = useState('')
  const photos = state.photos.filter((p) => p.orderId === order.id && p.stationId === stationId).length
  const set = (k: string, v: number | boolean | string) => setData((d) => ({ ...d, [k]: v }))

  async function save() {
    await work.record('INSPECTION', order.id, { stationId, data, observation: observation.trim() || null })
    nav.back()
  }

  async function skip() {
    await work.record('SKIP_STATION', order.id, { stationId, reason: reason.trim() })
    nav.back()
  }

  const footer = skipping
    ? <>
        <Button label="Confirmar: no se pudo inspeccionar" variant="danger" disabled={!reason.trim()} onPress={() => void skip()} />
        <Button label="Cancelar" variant="secondary" onPress={() => setSkipping(false)} />
      </>
    : <>
        <Button label="Guardar inspección" onPress={() => void save()} />
        <Button label="No se pudo inspeccionar" variant="secondary" onPress={() => setSkipping(true)} />
      </>

  return (
    <Screen title={`Estación ${station.code}`} subtitle={`${STATION_LABEL[station.type]}${station.zone ? ` · ${station.zone}` : ''}`}
      onBack={nav.back} footer={footer}>
      {skipping ? (
        <Card>
          <Input label="¿Por qué no se pudo inspeccionar?" value={reason} onChangeText={setReason} multiline
            placeholder="Ej.: zona bloqueada por mercancía" />
        </Card>
      ) : (
        <>
          <Card>
            {station.type === 'EC' && <>
              <Choice label="Consumo de cebo" value={Number(data.baitConsumptionPct)} onChange={(v) => set('baitConsumptionPct', v)}
                options={BAIT_LEVELS.map((v) => ({ value: v, label: `${v}%` }))} />
              <Toggle label="¿Roedor capturado?" value={Boolean(data.rodentCaptured)} onChange={(v) => set('rodentCaptured', v)} />
              <Toggle label="¿Se repuso el cebo?" value={Boolean(data.baitReplaced)} onChange={(v) => set('baitReplaced', v)} />
              <Choice label="Estado de la estación" value={String(data.stationStatus)} onChange={(v) => set('stationStatus', v)}
                options={Object.entries(STATION_STATUS).map(([value, label]) => ({ value, label }))} />
            </>}
            {station.type !== 'EC' && <>
              <Text style={s.h2}>Capturas</Text>
              {Object.entries(COUNTERS[station.type]).map(([k, label]) =>
                <Counter key={k} label={label} value={Number(data[k] ?? 0)} onChange={(v) => set(k, v)} />)}
              <Muted>Total: {totalCaptures(station.type, data)}</Muted>
            </>}
            {station.type === 'UV' &&
              <Choice label="Estado de la lámpara" value={String(data.lampStatus)} onChange={(v) => set('lampStatus', v)}
                options={Object.entries(LAMP_STATUS).map(([value, label]) => ({ value, label }))} />}
          </Card>
          <Card>
            <Toggle label="¿Brecha estructural? (hueco, puerta sin sello, vía de ingreso)" value={Boolean(data.structuralBreach)}
              onChange={(v) => set('structuralBreach', v)} />
            <Input label="Observación (opcional)" value={observation} onChangeText={setObservation} multiline maxLength={1000} />
            <Button label={photos ? `Foto agregada (${photos}) · tomar otra` : 'Tomar foto'} variant="secondary"
              onPress={() => void takePhoto(work, order.id, stationId)} />
            {photos > 0 && <Text style={{ color: colors.primary }}>Se enviará al sincronizar.</Text>}
          </Card>
        </>
      )}
    </Screen>
  )
}
