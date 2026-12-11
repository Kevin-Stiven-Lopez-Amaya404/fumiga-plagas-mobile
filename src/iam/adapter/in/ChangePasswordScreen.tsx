import { useState } from 'react'
import { Text } from 'react-native'
import { Button, Card, Input, Muted, Screen } from '../../../shared/ui'
import { colors } from '../../../theme'
import { firstName, passwordProblem } from '../../domain/session'

/**
 * ADR-006: quien entra con la clave temporal que le dio el administrador la cambia antes de usar la app.
 * Con onBack es el cambio voluntario desde Perfil (técnico y cliente).
 */
export function ChangePasswordScreen({ fullName, onChange, onDone, onLogout, onBack }: {
  fullName: string
  onChange: (current: string, next: string) => Promise<void>
  onDone?: () => void
  onLogout?: () => void
  onBack?: () => void
}) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const problem = next ? passwordProblem(next) : null
  const mismatch = confirm && confirm !== next ? 'Las claves no coinciden' : null

  async function save() {
    setError(null)
    setSaving(true)
    try {
      await onChange(current, next)
      if (onBack) setSaved(true)
      else onDone?.()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cambiar la clave')
    } finally {
      setSaving(false)
    }
  }

  if (onBack) {
    const ready = !saving && !!current && !!next && !problem && next === confirm
    return (
      <Screen title="Cambiar contraseña" onBack={onBack}
        footer={saved ? <Button label="Volver al perfil" onPress={onBack} />
          : <Button label={saving ? 'Guardando…' : 'Guardar nueva clave'} disabled={!ready} onPress={() => void save()} />}>
        {saved ? <Card><Text style={{ color: colors.accent, fontWeight: '700' }} accessibilityRole="alert">Tu clave quedó actualizada. Úsala la próxima vez que entres.</Text></Card> : <>
          <Muted>Escribe tu clave actual y elige una nueva.</Muted>
          <Card>
            <Input label="Clave actual" value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" />
            <Input label="Nueva clave" value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" />
            <Text style={{ color: problem ? colors.error : colors.onSurfaceVariant }}>{problem ?? 'Mínimo 10 caracteres, con letras y números.'}</Text>
            <Input label="Repite la nueva clave" value={confirm} onChangeText={setConfirm} secureTextEntry autoCapitalize="none" />
            {(mismatch || error) && <Text style={{ color: colors.error }} accessibilityRole="alert">{mismatch ?? error}</Text>}
          </Card>
        </>}
      </Screen>
    )
  }

  return (
    <Screen title="Crea tu clave" subtitle={`Hola, ${firstName(fullName)}`}
      footer={<>
        <Button label={saving ? 'Guardando…' : 'Guardar y entrar'} disabled={saving || !current || !next || !!problem || next !== confirm}
          onPress={() => void save()} />
        <Button label="Salir" variant="secondary" onPress={() => onLogout?.()} />
      </>}>
      <Muted>Entraste con la clave temporal que te entregó el administrador. Elige una clave propia para continuar.</Muted>
      <Card>
        <Input label="Clave temporal" value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" />
        <Input label="Nueva clave" value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" />
        <Text style={{ color: problem ? colors.error : colors.onSurfaceVariant }}>{problem ?? 'Mínimo 10 caracteres, con letras y números.'}</Text>
        <Input label="Repite la nueva clave" value={confirm} onChangeText={setConfirm} secureTextEntry autoCapitalize="none" />
        {(mismatch || error) && <Text style={{ color: colors.error }} accessibilityRole="alert">{mismatch ?? error}</Text>}
      </Card>
    </Screen>
  )
}
