import type { AuthGateway } from '../../application/ports'
import { InvalidCredentialsError, type Role, type Session } from '../../domain/session'

// En un telefono real "localhost" es el telefono: definir EXPO_PUBLIC_API_URL con la IP del PC
// (emulador Android: http://10.0.2.2:8080).
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080'

// DTO segun fumiga-plagas-contracts/openapi/iam.yaml.
// shortcut: tipo escrito a mano; generarlo con openapi-typescript cuando crezca la API.
interface LoginResponse {
  accessToken: string
  expiresIn: number
  role: Role
  fullName: string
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
    }
    return session
  },
}
