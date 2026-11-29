import { useState } from 'react'
import { Text } from 'react-native'
import type { Session } from '../../../iam/domain/session'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import { missingToFinalize, workOf, type FieldOrder, type Signer } from '../../domain/field'
import { Badge, Button, Card, Input, Label, Muted, Screen, s } from '../../../shared/ui'
import { colors } from '../../../theme'
import { SignaturePad } from './SignaturePad'
import type { Nav } from './TechnicianApp'
import { takePhoto } from './takePhoto'

/** HU-TEC-008 y HU-TEC-009: firmas del técnico y del cliente, y cierre de la orden (RN-OPS-06). */
export function ClosingScreen({ work, state, nav, order, session }: {
  work: FieldWork; state: FieldState; nav: Nav; order: FieldOrder; session: Session
}) {
  const progress = workOf(order.id, state.journal, state.photos)
  const missing = missingToFinalize(order, progress)
  const [names, setNames] = useState<Record<Signer, string>>({
    TECHNICIAN: session.fullName, CUSTOMER: order.site.contactName ?? '',
  })
  const [editing, setEditing] = useState<Signer | null>(null)

  async function sign(signer: Signer, svgPath: string) {
    await work.record('SIGNATURE', order.id, { signer, signerName: names[signer].trim(), svgPath })
    setEditing(null)
  }

  async function finalize() {
    await work.record('FINALIZE', order.id)
    nav.home()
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
          {names[signer].trim()
            ? <SignaturePad label={`Firma: ${title}`} onSave={(svg) => void sign(signer, svg)} />
            : <Muted>Escribe el nombre para habilitar la firma.</Muted>}
        </>}
      </Card>
    )
  }

  return (
    <Screen title="Firmas y cierre" subtitle={order.code} onBack={nav.back}
      footer={<Button label="Finalizar servicio" disabled={missing.length > 0} onPress={() => void finalize()} />}>
      <Card>
        <Label>Antes de finalizar</Label>
        {missing.length === 0
          ? <Text style={{ color: colors.primary, fontWeight: '700' }}>Todo listo para finalizar.</Text>
          : missing.map((m) => <Muted key={m}>• {m}</Muted>)}
      </Card>
      <Button label={progress.photos ? `Fotos por enviar: ${progress.photos} · tomar otra` : 'Tomar foto general del servicio'}
        variant="secondary" onPress={() => void takePhoto(work, order.id, null)} />
      {signature('TECHNICIAN', 'Firma del técnico')}
      {signature('CUSTOMER', 'Firma del cliente')}
    </Screen>
  )
}
