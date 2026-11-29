import { Text } from 'react-native'
import type { Session } from '../../../iam/domain/session'
import type { FieldState } from '../../application/fieldWork'
import { Button, Card, Muted, Screen, s } from '../../../shared/ui'

export function ProfileScreen({ state, session, onLogout }: { state: FieldState; session: Session; onLogout: () => void }) {
  const waiting = state.pending.length + state.photos.length
  return (
    <Screen title="Mi perfil">
      <Card>
        <Text style={s.h2}>{session.fullName}</Text>
        <Muted>Técnico de campo</Muted>
      </Card>
      {waiting > 0 && <Muted>Tienes {waiting} registro(s) sin enviar. Quedan guardados en este teléfono y se envían cuando vuelvas a entrar.</Muted>}
      <Button label="Cerrar sesión" variant="danger" onPress={onLogout} />
    </Screen>
  )
}
