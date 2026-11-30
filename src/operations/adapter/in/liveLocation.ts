import * as Location from 'expo-location'
import { useEffect, useState } from 'react'
import type { LocationApi } from '../../application/ports'
import type { FieldOrder } from '../../domain/field'

export type Sharing = 'off' | 'sharing' | 'denied'

/**
 * Comparte la ubicación del técnico mientras una orden va en camino o en ejecución (decisión del dueño 2026-11-30).
 * shortcut: solo con la app abierta (permiso "mientras se usa"); para seguir con la pantalla apagada hace falta
 * ubicación en segundo plano (isAndroidBackgroundLocationEnabled + servicio en primer plano) y su permiso.
 */
export function useLiveLocation(api: LocationApi, order: FieldOrder | null): Sharing {
  const [status, setStatus] = useState<Sharing>('off')
  const orderId = order?.id ?? null

  useEffect(() => {
    if (!orderId) { setStatus('off'); return }
    let sub: Location.LocationSubscription | null = null
    let cancelled = false
    void (async () => {
      const perm = await Location.requestForegroundPermissionsAsync().catch(() => null)
      if (cancelled) return
      if (!perm?.granted) { setStatus('denied'); return }
      setStatus('sharing')
      sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 30_000, distanceInterval: 50 }, (pos) => {
        api.report(orderId, {
          lat: pos.coords.latitude, lng: pos.coords.longitude,
          accuracyM: pos.coords.accuracy == null ? null : Math.round(pos.coords.accuracy),
          recordedAt: new Date(pos.timestamp).toISOString(),
        }).then((active) => { if (!active) { sub?.remove(); setStatus('off') } })
          .catch(() => { /* sin señal: se envía la siguiente posición */ })
      })
      if (cancelled) sub.remove()
    })()
    return () => { cancelled = true; sub?.remove() }
  }, [api, orderId])

  return status
}
