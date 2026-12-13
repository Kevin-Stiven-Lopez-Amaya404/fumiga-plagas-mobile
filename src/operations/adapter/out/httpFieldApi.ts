import { File as DeviceFile, UploadType } from 'expo-file-system'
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
      const q = new URLSearchParams({ photoId: p.photoId, takenAt: p.takenAt })
      if (p.stationId) q.set('stationId', p.stationId)
      const path = `/orders/${p.orderId}/photos?${q}`
      if (Platform.OS === 'web') {
        const form = new FormData()
        form.append('file', await (await fetch(p.uri)).blob(), `${p.photoId}.jpg`)
        await call(path, { method: 'POST', body: form })
        return
      }
      // Prueba en teléfono 2026-12-13: el FormData de React Native con {uri} nunca salía del teléfono (foto "en cola" para
      // siempre); la subida nativa de expo-file-system lee el archivo y manda el multipart ella misma.
      const file = new DeviceFile(p.uri)
      if (!file.exists) throw new Error('La foto ya no está en el teléfono; tómala de nuevo')
      let res: { status: number; body: string }
      try {
        res = await file.upload(`${API_URL}/api/v1${path}`, {
          uploadType: UploadType.MULTIPART, fieldName: 'file', mimeType: p.mimeType, headers: { Authorization: `Bearer ${token}` },
        })
      } catch {
        throw new OfflineError()
      }
      if (res.status === 401) throw new SessionExpiredError()
      if (res.status >= 500) throw new OfflineError()
      if (res.status >= 300) {
        const msg = (() => { try { return (JSON.parse(res.body) as { message?: string }).message } catch { return undefined } })()
        throw new Error(msg ?? `Error ${res.status}`)
      }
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
