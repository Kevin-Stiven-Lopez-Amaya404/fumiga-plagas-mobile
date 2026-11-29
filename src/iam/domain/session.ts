// Dominio iam en la app movil: puro, sin React Native ni fetch.

export type Role = 'ADMIN' | 'TECHNICIAN' | 'CUSTOMER'

export interface Session {
  accessToken: string
  expiresAt: number
  role: Role
  fullName: string
  /** Entro con una clave temporal (ADR-006): debe cambiarla antes de usar la app. */
  mustChangePassword?: boolean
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

/** RN-IAM-05: la misma regla que valida iam-service, para avisar antes de enviar. */
export function passwordProblem(password: string): string | null {
  if (password.length < 10) return 'Debe tener al menos 10 caracteres'
  if (!/[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(password) || !/\d/.test(password)) return 'Debe tener letras y números'
  return null
}
