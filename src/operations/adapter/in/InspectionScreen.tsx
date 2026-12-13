import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import {
  BAIT_LEVELS, CATCH_RANGES, COUNTERS, EVIDENCE, inspectionDefaults, LAMP_STATUS, STATION_LABEL, STATION_STATUS, totalCaptures,
  type FieldOrder, type InspectionData, type StationType,
} from '../../domain/field'
import {
  Badge, Button, Card, CardTitle, Choice, Counter, Icon, Input, Label, Muted, Progress, Screen, Toggle, s, type IconName,
} from '../../../shared/ui'
import { colors } from '../../../theme'
import type { Nav } from './TechnicianApp'

const TYPE_ICON: Record<StationType, IconName> = { EC: 'rodent', UV: 'lightbulb-on-outline', TP: 'layers-outline' }
const STATUS_ICON: Record<keyof typeof STATION_STATUS, IconName> = { GOOD: 'check-circle-outline', DAMAGED: 'wrench-outline', MISSING: 'help-circle-outline', REPLACED: 'swap-horizontal' }
const LAMP_ICON: Record<keyof typeof LAMP_STATUS, IconName> = { OK: 'check-circle-outline', TUBE_BROKEN: 'lightbulb-off-outline', NEEDS_CLEANING: 'broom', BALLAST_FAILING: 'flash-alert-outline' }
const EVIDENCE_ICON: Record<keyof typeof EVIDENCE, IconName> = { NONE: 'check-circle-outline', ALIVE: 'rodent', DEAD: 'skull-outline', TRACES: 'paw', GNAWED: 'food-drumstick-off-outline' }
const HINT: Record<string, string> = { cockroaches: 'Blattodea', ants: 'Formicidae', spiders: 'Araneae' }
// Etiquetas rápidas de Stitch: un toque agrega el texto a la observación.
const QUICK: Record<StationType, string[]> = {
  EC: ['Cebo mohoso', 'Estación obstruida', 'Rastros de roedor'],
  UV: ['Lámina adhesiva cambiada', 'Lámpara limpia', 'Mucha actividad'],
  TP: ['Pegamento limpio', 'Trampa reemplazada', 'Humedad en zona'],
}

/** HU-TEC-005: registro de inspección según el tipo de estación (RN-OPS-05), como las 3 variantes de Stitch. */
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
  const addTag = (tag: string) => setObservation((o) => (o.includes(tag) ? o : o ? `${o}. ${tag}` : tag))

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
    : <Button label="Guardar registro" icon="content-save-outline" onPress={() => void save()} />

  const total = totalCaptures(station.type, data)

  return (
    <Screen title={`Estación ${station.code}`} subtitle={order.code} onBack={nav.back} footer={footer}>
      <Card>
        <View style={s.row}>
          <Badge label={order.code} tone="info" />
          {station.zone && <Badge label={station.zone} icon="map-marker-outline" />}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={TYPE_ICON[station.type]} color="#fff" size={28} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 12, letterSpacing: 0.6 }}>ESTACIÓN ACTIVA • {station.code}</Text>
            <Text style={[s.h2, { fontSize: 19 }]}>{STATION_LABEL[station.type]}</Text>
          </View>
        </View>
      </Card>

      {skipping ? (
        <Card>
          <Input label="¿Por qué no se pudo inspeccionar?" value={reason} onChangeText={setReason} multiline
            placeholder="Ej.: zona bloqueada por mercancía" />
        </Card>
      ) : (
        <>
          {station.type === 'EC' && <>
            <Card>
              <CardTitle icon="chart-donut" right={<Badge label={`${String(data.baitConsumptionPct)}%`} tone="ok" />}>Consumo de cebo</CardTitle>
              <Progress done={Number(data.baitConsumptionPct)} total={100} label={`Consumo ${String(data.baitConsumptionPct)}%`} />
              <Choice label="Porcentaje consumido" value={Number(data.baitConsumptionPct)} onChange={(v) => set('baitConsumptionPct', v)}
                options={BAIT_LEVELS.map((v) => ({ value: v, label: `${v}%` }))} />
            </Card>
            <Card>
              <CardTitle icon="magnify">¿Hubo captura? Evidencia encontrada</CardTitle>
              <Choice label="Evidencia" columns={2} value={String(data.evidence ?? '')} onChange={(v) => set('evidence', v)}
                options={Object.entries(EVIDENCE).map(([value, label]) => ({ value, label, icon: EVIDENCE_ICON[value as keyof typeof EVIDENCE] }))} />
            </Card>
            <Card><Toggle label="Cebo repuesto" value={Boolean(data.baitReplaced)} onChange={(v) => set('baitReplaced', v)} /></Card>
            <Card>
              <CardTitle icon="check-decagram-outline">Estado de la estación</CardTitle>
              <Choice label="Estado" columns={2} value={String(data.stationStatus)} onChange={(v) => set('stationStatus', v)}
                options={Object.entries(STATION_STATUS).map(([value, label]) => ({ value, label, icon: STATUS_ICON[value as keyof typeof STATION_STATUS] }))} />
            </Card>
          </>}

          {station.type === 'UV' && (
            <Card>
              <CardTitle icon="bug-outline" right={<Badge label={String(data.catchRange ?? '–')} tone={total ? 'warn' : 'ok'} />}>
                ¿Cuántos insectos cayeron?
              </CardTitle>
              <Choice label="Rango de capturas" columns={3} value={String(data.catchRange ?? '')} onChange={(v) => set('catchRange', v)}
                options={CATCH_RANGES.map((r) => ({ value: r, label: r === '100+' ? 'Más de 100' : r }))} />
            </Card>
          )}

          {station.type === 'TP' && (
            <Card>
              <CardTitle icon="bug-outline" right={<Badge label={`Total: ${total}`} tone={total ? 'warn' : 'ok'} />}>Conteo de rastreros</CardTitle>
              {Object.entries(COUNTERS.TP).map(([k, label]) =>
                <Counter key={k} label={label} hint={HINT[k]} value={Number(data[k] ?? 0)} onChange={(v) => set(k, v)} />)}
            </Card>
          )}

          {station.type === 'UV' && (
            <Card>
              <CardTitle icon="lightbulb-outline">Estado de la lámpara</CardTitle>
              <Choice label="Lámpara" columns={2} value={String(data.lampStatus)} onChange={(v) => set('lampStatus', v)}
                options={Object.entries(LAMP_STATUS).map(([value, label]) => ({ value, label, icon: LAMP_ICON[value as keyof typeof LAMP_STATUS] }))} />
            </Card>
          )}

          <Card>
            <Toggle label="¿Brecha estructural? (hueco, puerta sin sello, vía de ingreso)" value={Boolean(data.structuralBreach)}
              onChange={(v) => set('structuralBreach', v)} />
          </Card>

          <Card>
            <CardTitle icon="note-edit-outline" right={<Muted>Opcional</Muted>}>Observaciones</CardTitle>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {QUICK[station.type].map((tag) => (
                <Pressable key={tag} accessibilityRole="button" accessibilityLabel={`Agregar: ${tag}`} onPress={() => addTag(tag)}
                  style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: '#eef4fa' }}>
                  <Text style={{ color: colors.primary, fontWeight: '600' }}>+ {tag}</Text>
                </Pressable>
              ))}
            </View>
            <Input label="Observación" value={observation} onChangeText={setObservation} multiline maxLength={1000}
              placeholder={`Detalles sobre actividad o novedades de la estación ${station.code}…`} />
          </Card>

          <Card tone="soft" onPress={() => nav.go({ name: 'photos', orderId: order.id, stationId })} accessibilityLabel="Ir a toma de fotografías">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="camera-outline" size={26} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.h2}>Ir a toma de fotografías</Text>
                <Label>{photos ? `${photos} foto(s) por enviar` : `Evidencia de la estación ${station.code}`}</Label>
              </View>
              <Icon name="chevron-right" />
            </View>
          </Card>
          <Button label="No se pudo inspeccionar esta estación" variant="secondary" icon="alert-outline" onPress={() => setSkipping(true)} />
        </>
      )}
    </Screen>
  )
}
