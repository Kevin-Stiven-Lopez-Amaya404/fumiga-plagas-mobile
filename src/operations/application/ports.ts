import type { FieldDay, LastReading, PendingPhoto, SyncItem, SyncResult } from '../domain/field'

/** API de operations-service para la app del técnico (por el gateway). */
export interface FieldApi {
  myOrders(): Promise<FieldDay>
  sync(items: SyncItem[]): Promise<SyncResult[]>
  uploadPhoto(photo: PendingPhoto): Promise<void>
  /** Cliente 2026-12-12: enlace firmado de la encuesta para mandarlo por WhatsApp (necesita señal). */
  surveyLink(orderId: string): Promise<SurveyLink>
  /** FMP-SST-F-036: peso, rodenticida y fecha que dejó la última visita en cada estación de cebo. */
  lastReadings(): Promise<LastReading[]>
}

export interface SurveyLink { url: string; contactName: string | null; contactPhone: string | null; customerName: string }

/** Seguimiento en vivo: no pasa por la cola sin conexión (una posición vieja no sirve). */
export interface LocationApi {
  /** false: la orden ya no está en camino ni en ejecución; dejar de enviar. */
  report(orderId: string, p: { lat: number; lng: number; accuracyM: number | null; recordedAt: string }): Promise<boolean>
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
