import { useSyncExternalStore } from 'react'
import { SYNC_LABEL, type FieldDay, type LastReading, type PendingPhoto, type SyncItem, type SyncType } from '../domain/field'
import { OfflineError, SessionExpiredError, type FieldApi, type KeyValueStore } from './ports'

export interface FieldState {
  day: FieldDay | null
  downloadedAt: string | null
  /** Todo lo que el técnico registró (enviado o no): de aquí sale el progreso de cada orden. */
  journal: SyncItem[]
  /** clientIds que el servidor aún no confirmó. */
  pending: string[]
  photos: PendingPhoto[]
  /** "ordenId:estacionId" con al menos una foto ya subida (las subidas salen de `photos`). */
  sentPhotos?: string[]
  /** Lo que el servidor no aceptó, con su motivo (ya no cuenta en el progreso). */
  rejected: { what: string; orderId: string; reason: string }[]
  lastSyncAt: string | null
  /** Última lectura de cada estación de cebo (por stationId), para precargar el peso inicial sin señal. */
  readings?: Record<string, LastReading>
  syncing: boolean
  error: string | null
}

const EMPTY: FieldState = {
  day: null, downloadedAt: null, journal: [], pending: [], photos: [], rejected: [], lastSyncAt: null, syncing: false, error: null,
}
const BATCH = 500 // límite de POST /sync

interface Deps {
  api: FieldApi; store: KeyValueStore; storageKey: string; newId: () => string; now: () => string
  /** Borra el archivo de una foto que ya no hace falta (subida o descartada). */
  discardFile?: (uri: string) => void
}

/**
 * HU-TEC-002..009 + ADR-003: el técnico trabaja sin conexión. Cada acción se guarda primero en el teléfono
 * y luego se envía; el servidor responde por elemento (ACCEPTED | DUPLICATE | REJECTED).
 */
export class FieldWork {
  private state: FieldState = EMPTY
  private listeners = new Set<() => void>()

  constructor(private readonly deps: Deps) {}

  getState = () => this.state
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  surveyLink(orderId: string) {
    return this.deps.api.surveyLink(orderId)
  }

  async load(): Promise<void> {
    const raw = await this.deps.store.get(this.deps.storageKey)
    if (raw) this.set({ ...EMPTY, ...(JSON.parse(raw) as Partial<FieldState>), syncing: false, error: null }, false)
  }

  /** Descarga las órdenes de hoy y mañana. Sin red se sigue con lo último descargado. */
  async refresh(): Promise<void> {
    try {
      const day = await this.deps.api.myOrders()
      // si falla, se sigue con las lecturas guardadas: no es motivo para no trabajar
      const readings = await this.deps.api.lastReadings()
        .then((list) => Object.fromEntries(list.map((r) => [r.stationId, r])))
        .catch(() => this.state.readings)
      await this.set({ day, readings, downloadedAt: this.deps.now(), error: null })
    } catch (e) {
      await this.set({ error: message(e) })
    }
  }

  async record(type: SyncType, orderId: string, payload: Record<string, unknown> = {}): Promise<void> {
    const item: SyncItem = { clientId: this.deps.newId(), type, orderId, payload, deviceTime: this.deps.now() }
    await this.set({ journal: [...this.state.journal, item], pending: [...this.state.pending, item.clientId] })
    void this.syncNow()
  }

  async addPhoto(orderId: string, stationId: string | null, uri: string, mimeType: string): Promise<void> {
    const photo: PendingPhoto = { photoId: this.deps.newId(), orderId, stationId, uri, mimeType, takenAt: this.deps.now() }
    await this.set({ photos: [...this.state.photos, photo] })
    void this.syncNow()
  }

  /** El técnico descarta una foto mala antes de que se envíe. */
  async removePhoto(photoId: string): Promise<void> {
    const photo = this.state.photos.find((p) => p.photoId === photoId)
    if (!photo) return
    await this.set({ photos: this.state.photos.filter((p) => p.photoId !== photoId) })
    this.deps.discardFile?.(photo.uri)
  }

  /** Cliente 2026-12-13: roedor muerto exige foto; cuenta la que espera envío y la ya subida. */
  /** stationId null = foto general del servicio. Cuenta las que esperan en el teléfono y las ya subidas. */
  hasPhoto(orderId: string, stationId: string | null): boolean {
    return this.state.photos.some((p) => p.orderId === orderId && p.stationId === stationId)
      || (this.state.sentPhotos ?? []).includes(`${orderId}:${stationId ?? 'general'}`)
  }

  async dismissRejected(): Promise<void> {
    await this.set({ rejected: [] })
  }

  /** Envía la cola en el orden en que se registró, luego las fotos (necesitan la orden ya iniciada). */
  async syncNow(): Promise<void> {
    if (this.state.syncing) return
    await this.set({ syncing: true, error: null })
    try {
      while (this.state.pending.length > 0) {
        const ids = new Set(this.state.pending.slice(0, BATCH))
        const batch = this.state.journal.filter((i) => ids.has(i.clientId))
        const results = await this.deps.api.sync(batch)
        const rejected = new Map(results.filter((r) => r.result === 'REJECTED').map((r) => [r.clientId, r.reason ?? 'Rechazado']))
        const answered = new Set(results.map((r) => r.clientId))
        await this.set({
          pending: this.state.pending.filter((id) => !answered.has(id)),
          // Un rechazo sale del progreso local: lo que cuenta es lo que el servidor aceptó.
          journal: this.state.journal.filter((i) => !rejected.has(i.clientId)),
          rejected: [...this.state.rejected, ...batch.filter((i) => rejected.has(i.clientId))
            .map((item) => ({ what: SYNC_LABEL[item.type], orderId: item.orderId, reason: rejected.get(item.clientId)! }))],
        })
        if (answered.size === 0) break // respuesta vacía: no insistir en un bucle
      }
      for (const photo of this.state.photos) {
        let reason: string | null = null
        try {
          await this.deps.api.uploadPhoto(photo)
        } catch (e) {
          if (e instanceof OfflineError || e instanceof SessionExpiredError) throw e
          reason = message(e) // el servidor no la acepta (tamaño, formato): no bloquea la cola
        }
        await this.set({
          photos: this.state.photos.filter((p) => p.photoId !== photo.photoId),
          // shortcut: la lista crece con cada estación fotografiada; podarla al cambiar de día si pesa
          sentPhotos: reason ? this.state.sentPhotos : [...(this.state.sentPhotos ?? []), `${photo.orderId}:${photo.stationId ?? 'general'}`],
          rejected: reason ? [...this.state.rejected, { what: 'Foto', orderId: photo.orderId, reason }] : this.state.rejected,
        })
        this.deps.discardFile?.(photo.uri)
      }
      await this.set({ lastSyncAt: this.deps.now() })
      await this.refresh()
    } catch (e) {
      await this.set({ error: message(e) })
    } finally {
      await this.set({ syncing: false })
    }
  }

  private async set(patch: Partial<FieldState>, persist = true): Promise<void> {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((l) => l())
    if (persist) {
      const { syncing: _s, error: _e, ...durable } = this.state
      await this.deps.store.set(this.deps.storageKey, JSON.stringify(durable))
    }
  }
}

function message(e: unknown): string {
  if (e instanceof OfflineError) return 'Sin conexión: lo registrado queda guardado y se enviará después.'
  if (e instanceof SessionExpiredError) return e.message
  return e instanceof Error ? e.message : 'Error al sincronizar'
}

export function useFieldState(work: FieldWork): FieldState {
  return useSyncExternalStore(work.subscribe, work.getState)
}
