// Dominio iam en la app movil: puro, sin React Native ni fetch.

export type Role = 'ADMIN' | 'TECHNICIAN' | 'CUSTOMER'

export interface Session {
  accessToken: string
  expiresAt: number
  role: Role
  fullName: string
}

/** La app movil es de tecnicos y clientes; el administrador usa el portal web. */
export function canUseMobileApp(role: Role): boolean {
  return role === 'TECHNICIAN' || role === 'CUSTOMER'
}

export function isExpired(session: Session, now: number): boolean {
  return now >= session.expiresAt
}

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName
}

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Correo o contraseña incorrectos')
  }
}

export class WrongAppError extends Error {
  constructor() {
    super('Los administradores ingresan desde el portal web.')
  }
}
