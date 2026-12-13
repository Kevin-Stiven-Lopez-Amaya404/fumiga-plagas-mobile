import { Platform } from 'react-native'
import { API_URL } from '../../../shared/config'
import { OfflineError, SessionExpiredError, type FieldApi, type LocationApi, type SurveyLink } from '../../application/ports'
import type { FieldDay, LastReading, SyncResult } from '../../domain/field'

// shortcut: DTOs escritos a mano segun operations-service; generarlos con openapi-typescript cuando exista operations.yaml.
export function httpFieldApi(token: string): FieldApi {
  async function call(path: string, init: RequestInit = {}): Promise<Response> {
    let res: Response
    try {
      res = await fetch(`${API_URL}/api/v1${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, ...init.headers } })
    } catch {
      throw new OfflineError()
    }
    if (res.status === 401) throw new SessionExpiredError()
    if (res.status >= 500) throw new OfflineError() // servidor caido o gateway sin servicio: reintentar luego
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { message?: string } | null
      throw new Error(body?.message ?? `Error ${res.status}`)
    }
    return res
  }

  return {
    async myOrders() {
      // Desde hace 14 días: el historial de "Mis órdenes" (Completadas); el servidor llega hasta mañana.
      const from = new Date(Date.now() - 14 * 86_400_000)
      const iso = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`
      return (await (await call(`/me/orders?from=${iso}`)).json()) as FieldDay
    },
    async sync(items) {
      const res = await call('/sync', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }),
      })
      return ((await res.json()) as { results: SyncResult[] }).results
    },
    async surveyLink(orderId) {
      return (await (await call(`/me/orders/${orderId}/survey`)).json()) as SurveyLink
    },
    async lastReadings() {
      return (await (await call('/me/last-readings')).json()) as LastReading[]
    },
    async uploadPhoto(p) {
      const form = new FormData()
      if (Platform.OS === 'web') {
        form.append('file', await (await fetch(p.uri)).blob(), `${p.photoId}.jpg`)
      } else {
        // React Native sube el archivo desde su uri
        form.append('file', { uri: p.uri, name: `${p.photoId}.jpg`, type: p.mimeType } as unknown as Blob)
      }
      const q = new URLSearchParams({ photoId: p.photoId, takenAt: p.takenAt })
      if (p.stationId) q.set('stationId', p.stationId)
      await call(`/orders/${p.orderId}/photos?${q}`, { method: 'POST', body: form })
    },
  }
}

export function httpLocationApi(token: string): LocationApi {
  return {
    async report(orderId, p) {
      const res = await fetch(`${API_URL}/api/v1/me/location`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, ...p }),
      })
      return res.status !== 409 // 409: la orden ya no está activa
    },
  }
}
