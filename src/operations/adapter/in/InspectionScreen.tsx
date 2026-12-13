import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import {
  consumedPct, COUNTERS, EVIDENCE, evidenceRequired, inspectionDefaults, rangeOf, LAMP_STATUS, STATION_LABEL, STATION_STATUS, totalCaptures,
  type FieldOrder, type InspectionData, type StationType,
} from '../../domain/field'
import {
  Badge, Button, Card, CardTitle, Choice, Counter, Icon, Input, Label, Muted, Progress, Screen, Toggle, s, type IconName,
} from '../../../shared/ui'
import { colors } from '../../../theme'
import type { Nav } from './TechnicianApp'
import { takePhoto } from './takePhoto'

// Lo que el técnico lleva escrito sin guardar, por orden y estación: ir a tomar fotos cierra esta pantalla
// y al volver no debe perderlo (roedor muerto exige foto).
// shortcut: vive en memoria; si se cierra la app se pierde el borrador, guardarlo en el teléfono si molesta
const drafts = new Map<string, { data: InspectionData; observation: string }>()

const TYPE_ICON: Record<StationType, IconName> = { EC: 'rodent', UV: 'lightbulb-on-outline', TP: 'layers-outline' }
const STATUS_ICON: Record<keyof typeof STATION_STATUS, IconName> = { GOOD: 'check-circle-outline', LOOSE: 'link-variant-off', DAMAGED: 'wrench-outline', MISSING: 'help-circle-outline', REPLACED: 'swap-horizontal' }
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
  const draftKey = `${order.id}:${stationId}`
  const draft = drafts.get(draftKey)
  const [data, setData] = useState<InspectionData>(draft?.data ?? (previous?.data as InspectionData) ?? inspectionDefaults(station.type, state.readings?.[stationId]))
  const [observation, setObservation] = useState(draft?.observation ?? (previous?.observation as string) ?? '')
  useEffect(() => { drafts.set(draftKey, { data, observation }) }, [draftKey, data, observation])
  const [skipping, setSkipping] = useState(false)
  const [reason, setReason] = useState('')
  const photos = state.photos.filter((p) => p.orderId === order.id && p.stationId === stationId).length
  const set = (k: string, v: number | boolean | string) => setData((d) => ({ ...d, [k]: v }))
  // pesos en gramos: acepta coma decimal ("2,5")
  const grams = (k: string) => (t: string) => set(k, Number.parseFloat(t.replace(',', '.')) || 0)
  const weighed = station.type === 'EC' && data.baitFinalG !== undefined
  const pct = weighed ? consumedPct(Number(data.baitInitialG), Number(data.baitFinalG)) : Number(data.baitConsumptionPct ?? 0)
  const badWeight = weighed && !(Number(data.baitInitialG) > 0)
  // Cliente 2026-12-13: sin la foto de la estación el técnico no sigue (hallazgo o estación no inspeccionada).
  const hasPhoto = work.hasPhoto(order.id, stationId)
  const evidence = evidenceRequired(station.type, data, observation)
  const needsPhoto = evidence !== null && !hasPhoto
  const photoButton = <Button label="Tomar foto de evidencia" icon="camera" variant="soft" onPress={() => void takePhoto(work, order.id, stationId)} />
  const addTag = (tag: string) => setObservation((o) => (o.includes(tag) ? o : o ? `${o}. ${tag}` : tag))

  async function save() {
    // los campos opcionales vacíos no se envían (el servidor valida la fecha si viene)
    const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== ''))
    await work.record('INSPECTION', order.id, { stationId, data: clean, observation: observation.trim() || null })
    drafts.delete(draftKey)
    nav.back()
  }

  async function skip() {
    await work.record('SKIP_STATION', order.id, { stationId, reason: reason.trim() })
    drafts.delete(draftKey)
    nav.back()
  }

  const footer = skipping
    ? <>
        {!hasPhoto && <><Muted>Toma una foto que muestre por qué no se pudo inspeccionar.</Muted>{photoButton}</>}
        <Button label="Confirmar: no se pudo inspeccionar" variant="danger" disabled={!reason.trim() || !hasPhoto} onPress={() => void skip()} />
        <Button label="Cancelar" variant="secondary" onPress={() => setSkipping(false)} />
      </>
    : <>
        {badWeight && <Muted>Escribe el peso inicial del cebo para guardar.</Muted>}
        {needsPhoto && <><Muted>{evidence}: toma al menos una foto de evidencia para guardar.</Muted>{photoButton}</>}
        <Button label="Guardar registro" icon="content-save-outline" disabled={badWeight || needsPhoto} onPress={() => void save()} />
      </>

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
              <CardTitle icon="scale" right={<Badge label={`${pct}% consumido`} tone={pct >= 75 ? 'warn' : 'ok'} />}>Peso del cebo</CardTitle>
              <Progress done={pct} total={100} label={`Consumo ${pct}%`} />
              {weighed && (
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ flex: 1 }}><Input label="Peso inicial (g)" keyboardType="decimal-pad" selectTextOnFocus
                    defaultValue={String(data.baitInitialG || '')} onChangeText={grams('baitInitialG')} /></View>
                  <View style={{ flex: 1 }}><Input label="Peso final (g)" keyboardType="decimal-pad" selectTextOnFocus
                    defaultValue={String(data.baitFinalG ?? '')} onChangeText={grams('baitFinalG')} /></View>
                </View>
              )}
              <Input label="Rodenticida" value={String(data.rodenticide ?? '')} onChangeText={(t) => set('rodenticide', t)} placeholder="Brodifacoum" />
              <Input label="En uso desde (AAAA-MM-DD)" value={String(data.rodenticideSince ?? '')} onChangeText={(t) => set('rodenticideSince', t)}
                placeholder="2026-11-15" keyboardType="numbers-and-punctuation" />
            </Card>
            <Card>
              <CardTitle icon="magnify">¿Hubo captura? Evidencia encontrada</CardTitle>
              <Choice label="Evidencia" columns={2} value={String(data.evidence ?? '')} onChange={(v) => set('evidence', v)}
                options={Object.entries(EVIDENCE).map(([value, label]) => ({ value, label, icon: EVIDENCE_ICON[value as keyof typeof EVIDENCE] }))} />
            </Card>
            <Card>
              <Toggle label="Cebo repuesto" value={Boolean(data.baitReplaced)} onChange={(v) => set('baitReplaced', v)} />
              {Boolean(data.baitReplaced) && <Input label="Peso del cebo nuevo (g)" keyboardType="decimal-pad"
                defaultValue={String(data.baitNewG ?? '')} onChangeText={grams('baitNewG')} />}
            </Card>
            <Card>
              <CardTitle icon="check-decagram-outline">Estado de la estación</CardTitle>
              <Choice label="Estado" columns={2} value={String(data.stationStatus)} onChange={(v) => set('stationStatus', v)}
                options={Object.entries(STATION_STATUS).map(([value, label]) => ({ value, label, icon: STATUS_ICON[value as keyof typeof STATION_STATUS] }))} />
            </Card>
          </>}

          {station.type !== 'EC' && (
            <Card>
              <CardTitle icon="bug-outline" right={<Badge label={`Total: ${total}${station.type === 'UV' ? ` · rango ${rangeOf(total)}` : ''}`} tone={total ? 'warn' : 'ok'} />}>
                {station.type === 'TP' ? 'Conteo de rastreros' : 'Capturas por tipo de insecto'}
              </CardTitle>
              {Object.entries(COUNTERS[station.type]).map(([k, label]) =>
                <Counter key={k} label={label} hint={HINT[k]} value={Number(data[k] ?? 0)} onChange={(v) => set(k, v)} />)}
            </Card>
          )}

          {station.type === 'UV' && (
            <Card>
              <Toggle label="¿Se limpió la unidad en esta visita?" value={Boolean(data.unitCleaned)} onChange={(v) => set('unitCleaned', v)} />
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
