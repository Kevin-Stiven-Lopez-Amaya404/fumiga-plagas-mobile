import { Text } from 'react-native'
import type { Session } from '../../../iam/domain/session'
import type { FieldState } from '../../application/fieldWork'
import type { LicenseStatus } from '../../domain/field'
import { Badge, Button, Card, Label, Muted, Screen, s } from '../../../shared/ui'

const LICENSE: Record<LicenseStatus, { label: string; tone: 'ok' | 'warn' | 'error'; hint?: string }> = {
  VALID: { label: 'CAP vigente', tone: 'ok' },
  EXPIRING: { label: 'CAP por vencer', tone: 'warn', hint: 'Vence en menos de 30 días. Renuévalo para seguir recibiendo órdenes.' },
  EXPIRED: { label: 'CAP vencido', tone: 'error', hint: 'Con el CAP vencido no se te pueden asignar órdenes (RN-OPS-02). Avisa al administrador.' },
}

/** HU-TEC-010: mi perfil y el vencimiento de mi CAP. */
export function ProfileScreen({ state, session, onLogout }: { state: FieldState; session: Session; onLogout: () => void }) {
  const waiting = state.pending.length + state.photos.length
  const me = state.day?.me
  const license = me?.licenseStatus ? LICENSE[me.licenseStatus] : null
  return (
    <Screen title="Mi perfil">
      <Card>
        <Text style={s.h2}>{session.fullName}</Text>
        <Muted>Técnico de campo{me ? ` · ${me.code}` : ''}</Muted>
      </Card>
      <Card>
        <Label>Carné de aplicador de plaguicidas (CAP)</Label>
        {!me ? <Muted>Sincroniza para ver tu CAP.</Muted>
          : !license ? <Badge label="Sin CAP registrado" tone="error" />
          : <>
              <Badge label={license.label} tone={license.tone} />
              <Muted>N.º {me.licenseNumber} · {me.licenseIssuer}</Muted>
              <Muted>Vence: {me.licenseExpiresOn}</Muted>
              {license.hint && <Muted>{license.hint}</Muted>}
            </>}
      </Card>
      {waiting > 0 && <Muted>Tienes {waiting} registro(s) sin enviar. Quedan guardados en este teléfono y se envían cuando vuelvas a entrar.</Muted>}
      <Button label="Cerrar sesión" variant="danger" onPress={onLogout} />
    </Screen>
  )
}
