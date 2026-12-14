import { useState } from 'react'
import { Text, View } from 'react-native'
import type { Session } from '../../../iam/domain/session'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import { INFESTATION, missingToFinalize, workOf, type FieldOrder, type Signer } from '../../domain/field'
import { Badge, Button, Card, CardTitle, Choice, Info, Input, Label, Muted, Progress, Screen, Stat, s } from '../../../shared/ui'
import { colors } from '../../../theme'
import { SignaturePad } from './SignaturePad'
import type { Nav } from './TechnicianApp'
import { dayLabel } from './format'

/** HU-TEC-008 y HU-TEC-009: firmas del técnico y del cliente, y cierre de la orden (RN-OPS-06). */
export function ClosingScreen({ work, state, nav, order, session }: {
  work: FieldWork; state: FieldState; nav: Nav; order: FieldOrder; session: Session
}) {
  const progress = workOf(order.id, state.journal, state.photos)
  // Cliente 2026-12-13: sin foto general del servicio no se cierra.
  const missing = [...missingToFinalize(order, progress), ...(work.hasPhoto(order.id, null) ? [] : ['Foto general del servicio'])]
  const [names, setNames] = useState<Record<Signer, string>>({
    TECHNICIAN: session.fullName, CUSTOMER: order.site.contactName ?? '',
  })
  const [customerRole, setCustomerRole] = useState('')
  // FMP-SST-F-037: cédula de quien firma (FIRMA / CC)
  const [documents, setDocuments] = useState<Record<Signer, string>>({ TECHNICIAN: '', CUSTOMER: '' })
  // al volver a la pantalla se recupera lo último escrito (si no, al salir del campo se borraría en el servidor)
  const [findings, setFindings] = useState(() => String(state.journal.findLast((i) => i.orderId === order.id && i.type === 'FINDINGS')?.payload.findings ?? ''))
  const [editing, setEditing] = useState<Signer | null>(null)

  async function sign(signer: Signer, svgPath: string) {
    await work.record('SIGNATURE', order.id, { signer, signerName: names[signer].trim(), svgPath,
      ...(documents[signer].trim() ? { signerDocument: documents[signer].trim() } : {}),
      ...(signer === 'CUSTOMER' && customerRole.trim() ? { signerRole: customerRole.trim() } : {}) })
    setEditing(null)
  }

  async function finalize() {
    await work.record('FINALIZE', order.id)
    // al detalle de la orden, donde está "Enviar encuesta por WhatsApp" (back volvía a Productos)
    nav.home()
    nav.go({ name: 'order', orderId: order.id })
  }

  const signature = (signer: Signer, title: string) => {
    const signedBy = progress.signers.get(signer)
    return (
      <Card>
        <Text style={s.h2}>{title}</Text>
        {signedBy && editing !== signer ? <>
          <Badge label={`Firmado por ${signedBy}`} tone="ok" />
          <Button label="Volver a firmar" variant="secondary" onPress={() => setEditing(signer)} />
        </> : <>
          <Input label="Nombre de quien firma" value={names[signer]} onChangeText={(v) => setNames((n) => ({ ...n, [signer]: v }))} />
          <Input label="Cédula" keyboardType="number-pad" maxLength={20} value={documents[signer]}
            onChangeText={(v) => setDocuments((d) => ({ ...d, [signer]: v.replace(/[^0-9A-Za-z.\- ]/g, '') }))} />
          {signer === 'CUSTOMER' && <Input label="Cargo (opcional)" placeholder="Ej.: Jefe de bodega" value={customerRole} onChangeText={setCustomerRole} />}
          {names[signer].trim()
            ? <SignaturePad label={`Firma: ${title}`} onSave={(svg) => void sign(signer, svg)} />
            : <Muted>Escribe el nombre para habilitar la firma.</Muted>}
        </>}
      </Card>
    )
  }

  const done = progress.inspected.size + progress.skipped.size
  return (
    <Screen title="Firmas y cierre" subtitle={order.code} onBack={nav.back}
      footer={<Button label="Finalizar orden" icon="check-all" disabled={missing.length > 0} onPress={() => void finalize()} />}>
      <Card>
        <View style={s.row}><Label>Orden de servicio</Label><Badge label={order.code} tone="info" /></View>
        <Info icon="office-building-outline">{order.site.customerName} – {order.site.siteName}</Info>
        <Info icon="calendar-outline">{dayLabel(order.date)}</Info>
      </Card>

      <Text style={[s.h2, { fontSize: 20 }]}>Resumen del servicio</Text>
      <Card>
        <CardTitle icon="map-marker-outline">Estaciones</CardTitle>
        <Text style={{ fontSize: 28, fontWeight: '800', color: colors.accent }}>{done} <Text style={{ fontSize: 16, color: colors.onSurfaceVariant }}>/ {order.scope.length}</Text></Text>
        <Progress done={done} total={order.scope.length} />
      </Card>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Stat value={progress.inspected.size} label="Inspeccionadas" tone="ok" />
        <Stat value={progress.applications.length} label="Productos" />
        <Stat value={progress.photos} label="Fotos por enviar" />
      </View>
      <Button label="Fotos generales del servicio" variant="soft" icon="camera-outline"
        onPress={() => nav.go({ name: 'photos', orderId: order.id, stationId: null })} />

      <Card>
        <CardTitle icon="bug-check-outline">Percepción de infestación</CardTitle>
        <Choice label="Nivel" columns={2} value={progress.infestation ?? ''}
          onChange={(v) => void work.record('FINDINGS', order.id, { infestationLevel: v, findings: findings.trim() || null })}
          options={Object.entries(INFESTATION).map(([value, label]) => ({ value, label }))} />
        <Input label="Hallazgos / observaciones generales" multiline value={findings} onChangeText={setFindings}
          onBlur={() => progress.infestation && void work.record('FINDINGS', order.id, { infestationLevel: progress.infestation, findings: findings.trim() || null })} />
      </Card>

      <Card tone={missing.length ? 'soft' : undefined}>
        <Label>Validación final</Label>
        {missing.length === 0
          ? <Badge label="Todo listo para finalizar" tone="ok" icon="check-circle-outline" />
          : missing.map((m) => <Muted key={m}>• {m}</Muted>)}
      </Card>
      {signature('CUSTOMER', 'Firma del cliente')}
      {signature('TECHNICIAN', 'Firma del técnico')}
    </Screen>
  )
}
