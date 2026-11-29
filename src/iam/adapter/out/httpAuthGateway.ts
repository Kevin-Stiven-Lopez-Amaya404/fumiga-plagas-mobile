import type { AuthGateway } from '../../application/ports'
import { API_URL } from '../../../shared/config'
import { InvalidCredentialsError, type Role, type Session } from '../../domain/session'

// DTO segun fumiga-plagas-contracts/openapi/iam.yaml.
// shortcut: tipo escrito a mano; generarlo con openapi-typescript cuando crezca la API.
interface LoginResponse {
  accessToken: string
  expiresIn: number
  role: Role
  fullName: string
  mustChangePassword: boolean
}

export const httpAuthGateway: AuthGateway = {
  async login(email, password) {
    let res: Response
    try {
      res = await fetch(`${API_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
    } catch {
      throw new Error('Sin conexión con el servidor')
    }
    if (res.status === 401 || res.status === 400) throw new InvalidCredentialsError()
    if (!res.ok) throw new Error('Error del servidor, intenta de nuevo')
    const body = (await res.json()) as LoginResponse
    const session: Session = {
      accessToken: body.accessToken,
      expiresAt: Date.now() + body.expiresIn * 1000,
      role: body.role,
      fullName: body.fullName,
      mustChangePassword: body.mustChangePassword,
    }
    return session
  },
  async forgotPassword(email) {
    let res: Response
    try {
      res = await fetch(`${API_URL}/api/v1/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })
    } catch {
      throw new Error('Sin conexión con el servidor')
    }
    if (!res.ok) throw new Error('No se pudo enviar el enlace, intenta de nuevo')
  },
}
