import type { Session } from '../domain/session'

export interface AuthGateway {
  login(email: string, password: string): Promise<Session>
  /** HU-IAM-001: pide el enlace por correo. Opcional: sin correo configurado no se ofrece. */
  forgotPassword?(email: string): Promise<void>
}

export interface SessionStore {
  load(): Promise<Session | null>
  save(session: Session): Promise<void>
  clear(): Promise<void>
}
