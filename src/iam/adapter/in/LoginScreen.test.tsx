import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { InvalidCredentialsError, type Session } from '../../domain/session'
import { LoginScreen } from './LoginScreen'

const session = (role: Session['role']): Session =>
  ({ accessToken: 't', expiresAt: Date.now() + 1000, role, fullName: 'Roberto Mendoza' })

async function fillAndSubmit() {
  await fireEvent.changeText(screen.getByLabelText('Correo electrónico'), 'roberto.mendoza@fumigaplagas.co')
  await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'clave')
  await fireEvent.press(screen.getByRole('button', { name: 'Iniciar sesión' }))
}

describe('LoginScreen (HU-TEC-001 / HU-CLI-001)', () => {
  it('un técnico entra', async () => {
    const onLogin = jest.fn()
    await render(<LoginScreen gateway={{ login: async () => session('TECHNICIAN') }} onLogin={onLogin} />)
    await fillAndSubmit()
    await waitFor(() => expect(onLogin).toHaveBeenCalledWith(expect.objectContaining({ role: 'TECHNICIAN' })))
  })

  it('un cliente entra', async () => {
    const onLogin = jest.fn()
    await render(<LoginScreen gateway={{ login: async () => session('CUSTOMER') }} onLogin={onLogin} />)
    await fillAndSubmit()
    await waitFor(() => expect(onLogin).toHaveBeenCalled())
  })

  it('un administrador es enviado al portal web', async () => {
    const onLogin = jest.fn()
    await render(<LoginScreen gateway={{ login: async () => session('ADMIN') }} onLogin={onLogin} />)
    await fillAndSubmit()
    expect(await screen.findByText('Los administradores ingresan desde el portal web.')).toBeTruthy()
    expect(onLogin).not.toHaveBeenCalled()
  })

  it('muestra el error de credenciales', async () => {
    await render(<LoginScreen gateway={{ login: async () => { throw new InvalidCredentialsError() } }} onLogin={jest.fn()} />)
    await fillAndSubmit()
    expect(await screen.findByText('Correo o contraseña incorrectos')).toBeTruthy()
  })

  it('¿Olvidaste tu clave? pide el enlace por correo (HU-IAM-001)', async () => {
    const forgotPassword = jest.fn(async () => undefined)
    await render(<LoginScreen gateway={{ login: async () => session('TECHNICIAN'), forgotPassword }} onLogin={jest.fn()} />)
    await fireEvent.press(screen.getByText('¿Olvidaste tu clave?'))
    await fireEvent.changeText(screen.getByLabelText('Correo electrónico'), 'roberto@fp.co')
    await fireEvent.press(screen.getByRole("button", { name: 'Enviar enlace' }))
    await waitFor(() => expect(forgotPassword).toHaveBeenCalledWith('roberto@fp.co'))
    expect(await screen.findByText(/te llegará un correo/)).toBeTruthy()
  })

  it('sin correo configurado no ofrece recuperar la clave', async () => {
    await render(<LoginScreen gateway={{ login: async () => session('TECHNICIAN') }} onLogin={jest.fn()} />)
    expect(screen.queryByText('¿Olvidaste tu clave?')).toBeNull()
  })
})
