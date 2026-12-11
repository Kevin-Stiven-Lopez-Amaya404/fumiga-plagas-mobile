import { Text, View } from 'react-native'
import type { Session } from '../../../iam/domain/session'
import type { FieldState } from '../../application/fieldWork'
import type { LicenseStatus } from '../../domain/field'
import { Badge, Button, Card, CardTitle, Info, Muted, Screen, initials, s } from '../../../shared/ui'
import { colors } from '../../../theme'

const LICENSE: Record<LicenseStatus, { label: string; tone: 'ok' | 'warn' | 'error'; hint?: string }> = {
  VALID: { label: 'CAP vigente', tone: 'ok' },
  EXPIRING: { label: 'CAP por vencer', tone: 'warn', hint: 'Vence en menos de 30 días. Renuévalo para seguir recibiendo órdenes.' },
  EXPIRED: { label: 'CAP vencido', tone: 'error', hint: 'Con el CAP vencido no se te pueden asignar órdenes (RN-OPS-02). Avisa al administrador.' },
}

/** HU-TEC-010: mi perfil y el vencimiento de mi CAP. */
export function ProfileScreen({ state, session, onLogout, onChangePassword }: {
  state: FieldState; session: Session; onLogout: () => void; onChangePassword: () => void
}) {
  const waiting = state.pending.length + state.photos.length
  const me = state.day?.me
  const license = me?.licenseStatus ? LICENSE[me.licenseStatus] : null
  return (
    <Screen title="Mi perfil" brand={{ who: `${me?.code ?? 'Técnico'} • Perfil` }}>
      <Card>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>{initials(session.fullName)}</Text>
          </View>
          <Text style={[s.h2, { fontSize: 22 }]}>{session.fullName}</Text>
          <Badge label={`Técnico de campo${me ? ` · ${me.code}` : ''}`} tone="info" icon="account-hard-hat-outline" />
        </View>
      </Card>
      <Card>
        <CardTitle icon="card-account-details-outline">Carné de aplicador (CAP)</CardTitle>
        {!me ? <Muted>Sincroniza para ver tu CAP.</Muted>
          : !license ? <Badge label="Sin CAP registrado" tone="error" />
          : <>
              <Badge label={license.label} tone={license.tone} />
              <Info icon="pound">{me.licenseNumber ?? ''} · {me.licenseIssuer ?? ''}</Info>
              <Info icon="calendar-outline">Vence: {me.licenseExpiresOn ?? ''}</Info>
              {license.hint && <Muted>{license.hint}</Muted>}
            </>}
      </Card>
      {waiting > 0 && <Muted>Tienes {waiting} registro(s) sin enviar. Quedan guardados en este teléfono y se envían cuando vuelvas a entrar.</Muted>}
      <Button label="Cambiar contraseña" variant="secondary" icon="lock-reset" onPress={onChangePassword} />
      <Button label="Cerrar sesión" variant="danger" icon="logout" onPress={onLogout} />
      <Text style={{ textAlign: 'center', color: colors.onSurfaceVariant, fontSize: 12 }}>Fumiplagas Institucionales · Neiva, Huila</Text>
    </Screen>
  )
}
