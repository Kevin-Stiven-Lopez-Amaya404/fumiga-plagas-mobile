import { fireEvent, render, screen } from '@testing-library/react-native'
import { ChangePasswordScreen } from './ChangePasswordScreen'

// Los íconos cargan fuentes (expo-asset), que no existen en jest.
jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }))

async function fill(current: string, next: string, confirm: string) {
  await fireEvent.changeText(screen.getByLabelText('Clave actual'), current)
  await fireEvent.changeText(screen.getByLabelText('Nueva clave'), next)
  await fireEvent.changeText(screen.getByLabelText('Repite la nueva clave'), confirm)
}

describe('ChangePasswordScreen desde Perfil', () => {
  it('cambia la clave y confirma', async () => {
    const onChange = jest.fn(async () => {})
    await render(<ChangePasswordScreen fullName="Roberto Mendoza" onBack={jest.fn()} onChange={onChange} />)
    await fill('ClaveVieja2026', 'ClaveNueva2026', 'ClaveNueva2026')
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar nueva clave' }))
    expect(onChange).toHaveBeenCalledWith('ClaveVieja2026', 'ClaveNueva2026')
    expect(await screen.findByText(/Tu clave quedó actualizada/)).toBeTruthy()
  })

  it('no deja guardar si las claves no coinciden', async () => {
    const onChange = jest.fn(async () => {})
    await render(<ChangePasswordScreen fullName="Roberto Mendoza" onBack={jest.fn()} onChange={onChange} />)
    await fill('ClaveVieja2026', 'ClaveNueva2026', 'OtraClave2026')
    expect(screen.getByText('Las claves no coinciden')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar nueva clave' }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('muestra el error del servidor (clave actual incorrecta)', async () => {
    await render(<ChangePasswordScreen fullName="Roberto Mendoza" onBack={jest.fn()}
      onChange={async () => { throw new Error('La clave actual no es correcta') }} />)
    await fill('mala', 'ClaveNueva2026', 'ClaveNueva2026')
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar nueva clave' }))
    expect(await screen.findByText('La clave actual no es correcta')).toBeTruthy()
  })
})
