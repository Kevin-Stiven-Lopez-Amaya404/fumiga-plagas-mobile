import type { FieldDay, PendingPhoto, SyncItem, SyncResult } from '../domain/field'

/** API de operations-service para la app del técnico (por el gateway). */
export interface FieldApi {
  myOrders(): Promise<FieldDay>
  sync(items: SyncItem[]): Promise<SyncResult[]>
  uploadPhoto(photo: PendingPhoto): Promise<void>
}

/** Almacenamiento local que sobrevive a cerrar la app (la cola sin conexión vive aquí). */
export interface KeyValueStore {
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<void>
}

/** Sin red: se reintenta después. Cualquier otro error del servidor se trata por elemento. */
export class OfflineError extends Error {
  constructor() { super('Sin conexión') }
}

export class SessionExpiredError extends Error {
  constructor() { super('Tu sesión expiró. Vuelve a iniciar sesión; lo pendiente no se pierde.') }
}
