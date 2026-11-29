import type { Session } from '../domain/session'

export interface AuthGateway {
  login(email: string, password: string): Promise<Session>
}

export interface SessionStore {
  load(): Promise<Session | null>
  save(session: Session): Promise<void>
  clear(): Promise<void>
}
